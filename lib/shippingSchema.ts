import { z } from "zod";
import { KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE } from "@/lib/phone";


export const shippingFormSchema = z.object({
    // one field; split into first/last on submit. Requires at least two words.
    fullname: z.string()
        .trim()
        .regex(/^[a-zA-Z]+(?:[ '-][a-zA-Z]+)+$/, { message: "Enter your first and last name" })
        .max(60, { message: "Name is too long" }),
    phonenumber: z.string()
        .transform((v) => v.replace(/\s+/g, ""))
        .pipe(z.string().regex(KENYAN_PHONE_REGEX, { message: KENYAN_PHONE_MESSAGE })),
    // optional: where we send the order confirmation
    email: z.union([z.literal(""), z.string().trim().email({ message: "Enter a valid email, or leave it empty" }).max(120)]).optional(),
    city: z.string()
        .regex(/^[a-zA-Z\s'-]+$/, { message: "Town can only contain letters" }),
    country: z.string(),
    state: z.string()
        .regex(/^[a-zA-Z\s'-]+$/, { message: "Select your county" }),
    address: z.string()
        .regex(/^[a-zA-Z0-9\s,.\-\/#']+$/, { message: "Address contains unsupported characters" }),
    // empty = pay with the delivery number; only filled when paying from a different phone
    payphone: z.preprocess(
        (v) => (typeof v === "string" ? v.replace(/\s+/g, "") : v),
        z.union([z.literal(""), z.string().regex(KENYAN_PHONE_REGEX, { message: "Enter a valid M-Pesa number, e.g. 0712 345 678" })])
    ).optional(),
    postalCode: z.string()
        .regex(/^\d{0,5}$/, { message: "Postal code is up to 5 digits" })
        .optional(),
});
