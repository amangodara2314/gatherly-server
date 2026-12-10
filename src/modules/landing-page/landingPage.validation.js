import { z } from "zod";
import { TEMPLATES, FONTS, SECTION_TYPES } from "../../constants/models.js";
import { SECTION_DEFAULTS } from "../../constants/landingPageDefaults.js";
import {
  emailSchema,
  phoneSchema,
  httpUrlSchema,
  imageUrlSchema,
  nullable,
} from "../../utils/validators.js";
import { eventIdParamsSchema } from "../event/event.validation.js";

const text = (max) => z.string().trim().max(max);
const required = (max) => z.string().trim().min(1, "Required").max(max);
const D = SECTION_DEFAULTS;

const highlightItem = z.object({
  title: required(80),
  description: text(300).default(""),
});

const scheduleItem = z.object({
  time: text(40).default(""),
  title: required(120),
  description: text(500).default(""),
});

const speakerItem = z.object({
  name: required(100),
  role: text(100).default(""),
  bio: text(500).default(""),
  photoUrl: nullable(imageUrlSchema),
});

const sponsorItem = z.object({
  name: required(100),
  tier: text(40).default(""),
  logoUrl: nullable(imageUrlSchema),
  websiteUrl: nullable(httpUrlSchema),
});

const faqItem = z.object({
  question: required(200),
  answer: required(1000),
});

const SECTION_DATA = {
  hero: z.object({
    heading: text(150).default(D.hero.heading),
    subheading: text(300).default(D.hero.subheading),
    ctaText: text(40).default(D.hero.ctaText),
  }),
  about: z.object({
    title: text(80).default(D.about.title),
    body: text(5000).default(D.about.body),
  }),
  highlights: z.object({
    title: text(80).default(D.highlights.title),
    items: z.array(highlightItem).max(12).default([]),
  }),
  schedule: z.object({
    title: text(80).default(D.schedule.title),
    items: z.array(scheduleItem).max(40).default([]),
  }),
  speakers: z.object({
    title: text(80).default(D.speakers.title),
    items: z.array(speakerItem).max(30).default([]),
  }),
  sponsors: z.object({
    title: text(80).default(D.sponsors.title),
    items: z.array(sponsorItem).max(30).default([]),
  }),
  venue: z.object({
    title: text(80).default(D.venue.title),
    address: text(300).default(""),
    mapLink: nullable(httpUrlSchema),
    directions: text(1000).default(""),
  }),
  faqs: z.object({
    title: text(80).default(D.faqs.title),
    items: z.array(faqItem).max(20).default([]),
  }),
  contact: z.object({
    title: text(80).default(D.contact.title),
    email: nullable(emailSchema),
    phone: nullable(phoneSchema),
    note: text(500).default(""),
  }),
};

const makeSection = (type) =>
  z.object({
    id: z.uuid("Invalid section id").optional(),
    type: z.literal(type),
    enabled: z.boolean().default(true),
    data: SECTION_DATA[type].prefault({}),
  });

export const sectionSchema = z.discriminatedUnion(
  "type",
  SECTION_TYPES.map(makeSection),
);

export const getLandingPageRequest = z.object({ params: eventIdParamsSchema });

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex color, e.g. #4f46e5");

export const updateThemeSchema = z.object({
  template: z.enum(TEMPLATES).optional(),
  theme: z
    .object({
      primaryColor: hexColor.optional(),
      backgroundColor: hexColor.optional(),
      textColor: hexColor.optional(),
      fontFamily: z.enum(FONTS).optional(),
    })
    .optional(),
});

export const updateThemeRequest = z.object({
  params: eventIdParamsSchema,
  body: updateThemeSchema,
});

export const replaceSectionsSchema = z
  .object({
    sections: z.array(sectionSchema).min(1).max(SECTION_TYPES.length),
  })
  .superRefine(({ sections }, ctx) => {
    const types = new Set();
    const ids = new Set();

    sections.forEach((section, index) => {
      if (types.has(section.type)) {
        ctx.addIssue({
          code: "custom",
          path: ["sections", index, "type"],
          message: `Only one "${section.type}" section is allowed`,
        });
      }
      types.add(section.type);

      if (section.id) {
        if (ids.has(section.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["sections", index, "id"],
            message: "Duplicate section id",
          });
        }
        ids.add(section.id);
      }

      if (section.type === "hero" && !section.enabled) {
        ctx.addIssue({
          code: "custom",
          path: ["sections", index, "enabled"],
          message: "The hero section can't be disabled",
        });
      }
    });

    if (!types.has("hero")) {
      ctx.addIssue({
        code: "custom",
        path: ["sections"],
        message: "A hero section is required",
      });
    }
  });

export const replaceSectionsRequest = z.object({
  params: eventIdParamsSchema,
  body: replaceSectionsSchema,
});

export const updateSectionSchema = z.object({
  enabled: z.boolean().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
});

export const updateSectionRequest = z.object({
  params: eventIdParamsSchema.extend({
    sectionId: z.uuid("Invalid section id"),
  }),
  body: updateSectionSchema,
});

export const uploadImageRequest = z.object({ params: eventIdParamsSchema });
