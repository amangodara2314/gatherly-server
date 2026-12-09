import { randomUUID } from "node:crypto";

export const SECTION_DEFAULTS = {
  hero: { heading: "", subheading: "", ctaText: "Register Now" },
  about: { title: "About the Event", body: "" },
  highlights: { title: "Highlights", items: [] },
  schedule: { title: "Event Schedule", items: [] },
  speakers: { title: "Speakers & Guests", items: [] },
  sponsors: { title: "Sponsors", items: [] },
  venue: { title: "Venue Details", address: "", mapLink: "", directions: "" },
  faqs: { title: "FAQs", items: [] },
  contact: { title: "Contact Us", email: "", phone: "", note: "" },
};

export const createSection = (type) => ({
  id: randomUUID(),
  type,
  enabled: true,
  data: structuredClone(SECTION_DEFAULTS[type]),
});

export const defaultSections = () =>
  ["hero", "about", "contact"].map(createSection);

export const defaultFormFields = () => [
  {
    key: "full_name",
    label: "Full Name",
    type: "text",
    isRequired: true,
    mapsTo: "name",
    locked: true,
  },
  {
    key: "email",
    label: "Email",
    type: "email",
    isRequired: true,
    mapsTo: "email",
    locked: true,
  },
  {
    key: "phone",
    label: "Phone",
    type: "phone",
    isRequired: false,
    mapsTo: "phone",
    locked: false,
  },
];
