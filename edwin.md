# Zuri Agency — Working M-Pesa STK Request

This document describes the M-Pesa STK Push request used by the working Zuri Agency production site.

The implementation lives in:

```text
src/services/mpesa.ts
```

It is a **Buy Goods / Till STK Push**, not a Paybill request.

## Endpoint

Production:

```text
POST https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest
Authorization: Bearer <access_token>
Content-Type: application/json
```

Sandbox:

```text
POST https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest
```

The environment is selected by:

```env
MPESA_ENVIRONMENT=production
```

## Access Token Request

Before sending the STK request, the server requests an OAuth access token:

```text
GET https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials
Authorization: Basic base64(MPESA_CONSUMER_KEY:MPESA_CONSUMER_SECRET)
```

The returned token is sent as:

```text
Authorization: Bearer <access_token>
```

## Request Body

Example for a KES 100 membership payment:

```json
{
  "BusinessShortCode": "<store/H.O shortcode, masked 783…>",
  "Password": "<base64(storeShortcode + MPESA_PASSKEY + Timestamp)>",
  "Timestamp": "20261103120000",
  "TransactionType": "CustomerBuyGoodsOnline",
  "Amount": 100,
  "PartyA": "2547XXXXXXXX",
  "PartyB": "1781595",
  "PhoneNumber": "2547XXXXXXXX",
  "CallBackURL": "https://www.zuriagency.co.ke/api/mpesa/callback",
  "AccountReference": "ZURXXXXXXXXX",
  "TransactionDesc": "Payment of KES 100"
}
```

## Key Details

- `BusinessShortCode` is the **Store/H.O shortcode** (`783…`), **not** the Till number.
- `PartyB` is the actual **Till number: `1781595`**.
- `TransactionType` must be `CustomerBuyGoodsOnline` for a Till.
- `PartyA` and `PhoneNumber` are the same normalized phone number in `2547…` or `2541…` format.
- `Password` is generated with the **Store/H.O shortcode**, not the Till number.
- `Timestamp` uses East Africa Time (UTC+3) in `YYYYMMDDHHmmss` format.
- `Amount` is rounded to a whole number.
- `AccountReference` is limited to 12 characters.
- The callback URL must be exactly:

```text
https://www.zuriagency.co.ke/api/mpesa/callback
```

## Password Generation

```ts
const raw = `${storeShortCode}${MPESA_PASSKEY}${timestamp}`
const password = Buffer.from(raw).toString("base64")
```

Where `storeShortCode` is the Store/H.O shortcode (`783…`), **not** `1781595`.

## Timestamp Generation

Safaricom requires East Africa Time (UTC+3):

```ts
function getTimestamp(): string {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000)
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, "0")
  const day = String(now.getUTCDate()).padStart(2, "0")
  const hours = String(now.getUTCHours()).padStart(2, "0")
  const minutes = String(now.getUTCMinutes()).padStart(2, "0")
  const seconds = String(now.getUTCSeconds()).padStart(2, "0")
  return `${year}${month}${day}${hours}${minutes}${seconds}`
}
```

## Phone Normalization

Safaricom expects the phone number in `2547XXXXXXXX` or `2541XXXXXXXX` format:

```ts
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  if (digits.startsWith("254")) return digits
  if (digits.startsWith("0")) return `254${digits.slice(1)}`
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`
  return digits
}
```

## Request Construction

```ts
const timestamp = getTimestamp()
const businessShortCode = getBusinessShortCode()
const partyB = getPartyB()
const password = getPassword(timestamp, businessShortCode)
const token = await getAccessToken()

const body = {
  BusinessShortCode: businessShortCode,
  Password: password,
  Timestamp: timestamp,
  TransactionType: getTransactionType(),
  Amount: Math.round(amount),
  PartyA: partyA,
  PartyB: partyB,
  PhoneNumber: partyA,
  CallBackURL: CALLBACK_URL,
  AccountReference: accountRef.slice(0, 12),
  TransactionDesc: `Payment of KES ${Math.round(amount)}`,
}

const res = await fetch(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(body),
  cache: "no-store",
})
```

## Store Number and Till Number Helpers

```ts
function getTransactionType(): "CustomerPayBillOnline" | "CustomerBuyGoodsOnline" {
  return isBuyGoods() ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline"
}

function getBusinessShortCode(): string {
  // For Buy Goods, this is the Store/H.O number used during Daraja Go Live.
  return isBuyGoods() ? STORE_NUMBER || PAYBILL_NUMBER : PAYBILL_NUMBER
}

function getPartyB(): string {
  // For Buy Goods, this is the actual Till number.
  return isBuyGoods() ? TILL_NUMBER : PAYBILL_NUMBER
}
```

## Production Environment

```env
MPESA_ENVIRONMENT=production
MPESA_SHORTCODE_TYPE=till
MPESA_BUSINESS_SHORTCODE=<Store/H.O shortcode, masked 783…>
MPESA_TILL_NUMBER=1781595
MPESA_CALLBACK_URL=https://www.zuriagency.co.ke/api/mpesa/callback
```

`MPESA_STORE_NUMBER` is optional. If it is not set, the Store/H.O shortcode falls back to `MPESA_BUSINESS_SHORTCODE`.

The following values are secrets and must not be exposed:

```env
MPESA_CONSUMER_KEY=<secret>
MPESA_CONSUMER_SECRET=<secret>
MPESA_PASSKEY=<secret>
```

## Successful Response

A successful STK request returns a response similar to:

```json
{
  "MerchantRequestID": "...",
  "CheckoutRequestID": "ws_CO_...",
  "ResponseCode": "0",
  "ResponseDescription": "Success. Request accepted for processing",
  "CustomerMessage": "Success. Request accepted for processing"
}
```

The `CheckoutRequestID` is stored and used to poll payment status.

## Production Logging

The live site logs only masked values:

```text
[M-Pesa] Sending STK push {
  environment: 'production',
  transactionType: 'CustomerBuyGoodsOnline',
  storeNumber: '783***',
  tillNumber: '178***',
  amount: 100,
  accountRef: 'ZUR...'
}
```

The full `Password` and `Bearer` token are not logged because they are derived from secrets.

## Common Failure Notes

- Using `CustomerPayBillOnline` against a Till can return Safaricom result code `2029`.
- Using the Till number as `BusinessShortCode` can return result code `2002`.
- Result code `4999` means the customer is still entering their PIN. It should remain **pending**, not failed.
- A delayed callback does not block activation. The status endpoint re-queries Safaricom and finalizes successful payments.
