'use client'
import { Form, FormField, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { siteConfig } from "@/lib/site"
import { Eye, EyeOff } from 'react-feather'
import { useState } from "react"
import Loader from "../ui/loaders/Loader"
import { SignInFormSchema } from "@/lib/authSchema"
import { signIn } from "@/services/auth"
import axios from "axios"
import toast from "react-hot-toast"
import useFirstNameStore from "@/store/usernameStore"
import GoogleButton, { OrDivider } from "./GoogleButton"

const inputBase =
    "h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 shadow-none transition-colors placeholder:text-espresso-900/35 focus-visible:border-espresso-900 focus-visible:ring-0"
const labelClass = "mb-2 block text-xs font-bold text-espresso-900"

export default function LoginForm({ googleEnabled = false, emailEnabled = false, notice }: { googleEnabled?: boolean; emailEnabled?: boolean; notice?: string }) {
    const router = useRouter()
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const { setFirstname } = useFirstNameStore()

    const form = useForm<z.infer<typeof SignInFormSchema>>({
        resolver: zodResolver(SignInFormSchema),
        defaultValues: { email: "", password: "" },
    })

    async function onSubmit(values: z.infer<typeof SignInFormSchema>) {
        try {
            setLoading(true)
            const res = await signIn(values?.email, values?.password)
            const { message, firstname } = res
            localStorage.setItem('firstname', firstname)
            setFirstname(firstname)
            form.reset()
            router.push('/')
            toast.success(message)
        } catch (error: any) {
            let errorMessage = 'An error occurred. Please try again.'
            if (axios.isAxiosError(error)) {
                if (error.response) {
                    errorMessage =
                        error.response.data?.error || error.response.data?.message || errorMessage
                } else {
                    errorMessage = 'Network error. Please try again.'
                }
            } else {
                errorMessage = 'An unexpected error occurred. Please try again later.'
            }
            toast.error(errorMessage)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div>
            <p className="eyebrow">Welcome back</p>
            <h1 className="mt-2 font-display text-4xl text-espresso-900">Sign in</h1>
            <p className="mt-2 text-sm text-espresso-600">Track your orders and check out faster.</p>
            {notice && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{notice}</p>}
            {googleEnabled && (
                <div className="mt-8">
                    <GoogleButton />
                    <OrDivider />
                </div>
            )}

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-5">
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <div>
                                <label className={labelClass} htmlFor="signin-form-input-email">Email</label>
                                <Input
                                    type="text"
                                    {...field}
                                    placeholder="you@example.com"
                                    className={inputBase}
                                    id="signin-form-input-email"
                                />
                                <FormMessage className="pt-2 text-xs text-red-600" />
                            </div>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                            <div>
                                <div className="flex items-center justify-between">
                                    <label className={labelClass} htmlFor="signin-form-input-password">Password</label>
                                    {emailEnabled ? (
                                        <Link href="/forgot-password" className="mb-2 text-xs text-espresso-600 underline underline-offset-4 hover:text-espresso-900">Forgot password?</Link>
                                    ) : (
                                        <a href={`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent("Hi Matchella, I forgot my account password.")}`} target="_blank" rel="noopener noreferrer" className="mb-2 text-xs text-espresso-600 underline underline-offset-4 hover:text-espresso-900">Forgot password?</a>
                                    )}
                                </div>
                                <div className="relative">
                                    <Input
                                        type={showPassword ? 'text' : 'password'}
                                        {...field}
                                        placeholder="Enter your password"
                                        className={`${inputBase} pr-11`}
                                        id="signin-form-input-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((s) => !s)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-ink-400 hover:text-ink-700"
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                                <FormMessage className="pt-2 text-xs text-red-600" />
                            </div>
                        )}
                    />

                    <button type="submit" disabled={loading} className="btn btn-butter h-12 w-full">
                        {loading ? <Loader /> : 'Sign in'}
                    </button>

                    <p className="text-center text-sm text-espresso-600">
                        New to Matchella?{' '}
                        <Link className="font-bold text-espresso-900 underline underline-offset-4" href="/register">
                            Create an account
                        </Link>
                    </p>
                </form>
            </Form>
        </div>
    )
}
