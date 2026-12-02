import { z } from "zod";
import { KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE } from "@/lib/phone";

//signup schema
export const SignUpFormSchema = z.object({
    firstname: z.string()
        .min(2, { message: "Firstname must be at least 2 characters" })
        .max(20, { message: "Lastname must be no more than 20 characters." })
        .regex(/^[a-zA-Z]+$/, { message: "Firstname can only contain letters." }),
    lastname: z.string()
        .min(2, { message: "Lastname must be at least 2 characters" })
        .max(20, { message: "Lastname must be no more than 20 characters." })
        .regex(/^[a-zA-Z]+$/, { message: "Lastname can only contain letters." }),
    phonenumber: z.string()
        .transform((v) => v.replace(/\s+/g, ""))
        .pipe(z.string().regex(KENYAN_PHONE_REGEX, { message: KENYAN_PHONE_MESSAGE })),
    email: z.string()
        .min(5, { message: "Enter a valid email", })
        .regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, { message: "Must be a valid email address with  'name@gmail.com' " }),
    password: z.string()
        // same rules as the server (server/accounts.ts)
        .min(8, { message: 'Password must be at least 8 characters long' })
        .max(100, { message: 'Password must be no more than 100 characters long' })
        .regex(/[a-z]/, { message: 'Password needs a lowercase letter' })
        .regex(/[A-Z]/, { message: 'Password needs an uppercase letter' })
        .regex(/\d/, { message: 'Password needs a number' })
});


//signin schema
export const SignInFormSchema = z.object({
    email: z.string()
        .min(5, { message: "Enter a valid email", })
        .regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, { message: "Must be a valid email address with  'name@gmail.com' " }),

    password: z.string()
        .min(1, { message: "Password is required" })
        .max(50, { message: "Password must be no more than 50 characters" })
});

