import type { Metadata } from "next"
import ContactPageContent from "./contact-content"

export const metadata: Metadata = {
  title: "Contact Us - Zuri Agency",
  description:
    "Get in touch with Zuri Agency. We're here to help by email.",
}

export default function ContactPage() {
  return <ContactPageContent />
}
