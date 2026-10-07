/**
 * Meta WhatsApp Template Generators
 * Compliant with Meta Business Messaging Policy and utility/marketing category guidelines.
 */

export interface BookingTemplateData {
  customerName: string;
  businessName: string;
  service: string;
  date: string;
  time: string;
  location: string;
}

export function buildBookingConfirmationTemplate(data: BookingTemplateData) {
  return {
    templateName: "appointment_confirmation_v1",
    languageCode: "en_US",
    components: [
      {
        type: "body" as const,
        parameters: [
          { type: "text" as const, text: data.customerName },
          { type: "text" as const, text: data.service },
          { type: "text" as const, text: data.date },
          { type: "text" as const, text: data.time },
          { type: "text" as const, text: data.location },
        ],
      },
    ],
  };
}

export function buildBookingReminderTemplate(data: BookingTemplateData) {
  return {
    templateName: "appointment_reminder_24h",
    languageCode: "en_US",
    components: [
      {
        type: "body" as const,
        parameters: [
          { type: "text" as const, text: data.customerName },
          { type: "text" as const, text: data.service },
          { type: "text" as const, text: data.time },
          { type: "text" as const, text: data.businessName },
        ],
      },
    ],
  };
}
