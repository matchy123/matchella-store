import { z } from "zod";
import { KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE } from "@/lib/phone";


export const shippingFormSchema = z.object({
    firstname: z.string()
        .min(2, { message: "Firstname must be at least 2 characters" })
        .max(20, { message: "Firstname must be no more than 20 characters." })
        .regex(/^[a-zA-Z]+$/, { message: "Firstname can only contain letters" }),
    lastname: z.string()
        .min(2, { message: "Lastname must be at least 2 characters" })
        .max(20, { message: "Lastname must be no more than 20 characters" })
        .regex(/^[a-zA-Z]+$/, { message: "Lastname can only contain letters" }),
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
    // the M-Pesa number to pay with (can be different from the delivery phone)
    payphone: z.string()
        .transform((v) => v.replace(/\s+/g, ""))
        .pipe(z.string().regex(KENYAN_PHONE_REGEX, { message: "Enter the M-Pesa number to pay with, e.g. 0712 345 678" })),
    postalCode: z.string()
        .regex(/^\d{0,5}$/, { message: "Postal code is up to 5 digits" })
        .optional(),
});
