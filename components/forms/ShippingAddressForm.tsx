'use client';

import { Form, FormField, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { z } from "zod";
import { Lock, Smartphone, CheckCircle2, X } from "lucide-react";
import Loader from "../ui/loaders/Loader";
import LoaderDark from "../ui/loaders/LoaderDark";
import { shippingFormSchema } from "@/lib/shippingSchema";
import { KENYAN_COUNTIES } from "@/constants/states";
import { MpesaMark } from "@/components/ui/PaymentMarks";
import { formatKES } from "@/lib/format";
import { deliveryFeeFor, deliveryTimeFor } from "@/lib/delivery";
import { getMe, placeOrder } from "@/services/order";
import useCartStore from "@/store/cartStore";
import useFirstNameStore from "@/store/usernameStore";
import { siteConfig } from "@/lib/site";
import toast from "react-hot-toast";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type FormValues = z.infer<typeof shippingFormSchema>;
type PayState = "idle" | "sending" | "waiting" | "success";

const inputBase =
  "h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 shadow-none transition-colors placeholder:text-espresso-900/35 focus-visible:border-espresso-900 focus-visible:ring-0";
const labelClass = "mb-2 block text-xs font-bold text-espresso-900";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-espresso-900/10 bg-white/60 p-5 sm:p-7">
      <h2 className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-espresso-900 text-[11px] text-cream">{n}</span>
        {title}
      </h2>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

export default function ShippingAddressForm({ cart }: { cart: Cart }) {
  const [payState, setPayState] = useState<PayState>("idle");
  const [orderRef, setOrderRef] = useState("");
  const { setGlobalCart } = useCartStore();
  const { firstname } = useFirstNameStore();

  const form = useForm<FormValues>({
    resolver: zodResolver(shippingFormSchema),
    defaultValues: {
      firstname: "",
      lastname: "",
      phonenumber: "",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      country: "Kenya",
    },
  });

  // Signed-in customers: fill in name and phone from their account
  useEffect(() => {
    if (!firstname) return;
    getMe()
      .then(({ user }) => {
        const v = form.getValues();
        if (!v.firstname) form.setValue("firstname", user.firstname);
        if (!v.lastname) form.setValue("lastname", user.lastname);
        if (!v.phonenumber) form.setValue("phonenumber", user.phoneNumber);
      })
      .catch(() => {});
  }, [firstname, form]);

  const county = form.watch("state");
  const deliveryFee = deliveryFeeFor(county || "Nairobi", cart.subtotal);
  const total = cart.subtotal + deliveryFee;
  const phone = form.watch("phonenumber");

  // DEMO ONLY: simulates the M-Pesa STK Push flow so the design can be reviewed.
  // TODO (backend phase): call /api/payments/mpesa/stk-push and wait for Safaricom's callback instead.
  const onSubmit = async (values: FormValues) => {
    setPayState("sending");
    await new Promise((r) => setTimeout(r, 1200));
    setPayState("waiting");
    await new Promise((r) => setTimeout(r, 4000));
    try {
      const res = await placeOrder({
        firstName: values.firstname,
        lastName: values.lastname,
        phoneNumber: values.phonenumber,
        address: values.address,
        city: values.city,
        state: values.state,
        postalCode: values.postalCode,
        country: "Kenya",
      });
      setOrderRef(res.order._id);
      setGlobalCart({ items: [], subtotal: 0, deliveryFee: 0, totalPrice: 0 });
      setPayState("success");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "We couldn't place your order. Please try again.");
      setPayState("idle");
    }
  };

  return (
    <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[1fr_400px]">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <Step n={1} title="Your details">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {(["firstname", "lastname"] as const).map((name) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <div>
                      <label className={labelClass}>{name === "firstname" ? "First name" : "Last name"}</label>
                      <Input type="text" autoComplete={name === "firstname" ? "given-name" : "family-name"} {...field} className={inputBase} />
                      <FormMessage className="pt-2 text-xs text-red-600" />
                    </div>
                  )}
                />
              ))}
            </div>
            <FormField
              control={form.control}
              name="phonenumber"
              render={({ field }) => (
                <div>
                  <label className={labelClass}>Phone number</label>
                  <Input type="tel" autoComplete="tel" {...field} placeholder="0712 345 678" className={inputBase} />
                  <p className="pt-2 text-xs text-espresso-600">We&apos;ll send the M-Pesa payment prompt and delivery updates to this number.</p>
                  <FormMessage className="pt-1 text-xs text-red-600" />
                </div>
              )}
            />
          </Step>

          <Step n={2} title="Delivery">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="state"
                render={() => (
                  <Controller
                    name="state"
                    control={form.control}
                    render={({ field }) => (
                      <div>
                        <label className={labelClass}>County</label>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className={`${inputBase} data-[placeholder]:text-espresso-900/35`}>
                            <SelectValue placeholder="Select county" />
                          </SelectTrigger>
                          <SelectContent className="max-h-72 rounded-xl">
                            <SelectGroup>
                              {KENYAN_COUNTIES.map((c) => (
                                <SelectItem key={c} value={c}>{c}</SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <FormMessage className="pt-2 text-xs text-red-600" />
                      </div>
                    )}
                  />
                )}
              />
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <div>
                    <label className={labelClass}>Town / area</label>
                    <Input type="text" {...field} placeholder="e.g. Kilimani" className={inputBase} />
                    <FormMessage className="pt-2 text-xs text-red-600" />
                  </div>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <div>
                  <label className={labelClass}>Street, building & house number</label>
                  <Input type="text" autoComplete="street-address" {...field} placeholder="e.g. Argwings Kodhek Rd, Apt 4B" className={inputBase} />
                  <FormMessage className="pt-2 text-xs text-red-600" />
                </div>
              )}
            />
            <div className="flex items-center justify-between rounded-xl bg-oat-100 px-4 py-3.5 text-sm">
              <span className="text-espresso-800">
                Door delivery · <span className="text-espresso-600">{deliveryTimeFor(county)}</span>
              </span>
              <span className="font-bold text-espresso-900">{deliveryFee === 0 ? "Free" : formatKES(deliveryFee)}</span>
            </div>
          </Step>

          <Step n={3} title="Payment">
            <div className="flex items-center justify-between rounded-xl border-2 border-espresso-900 bg-white px-4 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-espresso-900">
                  <span className="h-2.5 w-2.5 rounded-full bg-espresso-900" />
                </span>
                <MpesaMark />
              </div>
              <Smartphone className="h-5 w-5 text-espresso-600" />
            </div>
            <p className="text-sm text-espresso-700">
              When you tap Pay, you&apos;ll get an M-Pesa prompt on your phone. Enter your M-Pesa PIN to complete your order.
            </p>
          </Step>

          <button type="submit" disabled={cart.subtotal === 0 || payState !== "idle"} className="btn btn-dark h-14 w-full text-xs">
            {payState === "sending" ? <Loader /> : <><Lock className="h-3.5 w-3.5" /> Pay {formatKES(total)} with M-Pesa</>}
          </button>
        </form>
      </Form>

      {/* Summary */}
      <aside className="lg:sticky lg:top-28 lg:h-fit">
        <div className="rounded-3xl bg-oat-100 p-6 sm:p-7">
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Order summary</h2>
          <ul className="mt-5 space-y-4">
            {cart.items.map((item, index) => (
              <li key={index} className="flex gap-3">
                <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {item.product.images?.[0] && <Image src={item.product.images[0]} alt={item.product.name} fill sizes="64px" className="object-cover" />}
                  <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-espresso-900 px-1 text-[10px] font-bold text-cream">
                    {item.quantity}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-espresso-900">{item.product.name}</p>
                    <p className="mt-0.5 text-xs text-espresso-600">{item.color} · Size {item.size}</p>
                  </div>
                  <p className="shrink-0 text-sm text-espresso-900">{formatKES(item.subtotal)}</p>
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-6 space-y-3 border-t border-espresso-900/10 pt-5 text-sm">
            <div className="flex justify-between text-espresso-700">
              <dt>Subtotal</dt>
              <dd className="text-espresso-900">{formatKES(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-espresso-700">
              <dt>Delivery {county ? `(${county})` : ""}</dt>
              <dd className="text-espresso-900">{deliveryFee === 0 ? "Free" : formatKES(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-espresso-900/10 pt-4 text-base font-bold text-espresso-900">
              <dt>Total</dt>
              <dd>{formatKES(total)}</dd>
            </div>
          </dl>
        </div>
      </aside>

      {/* M-Pesa prompt (demo) */}
      {(payState === "waiting" || payState === "success") && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-espresso-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl bg-cream p-8 text-center shadow-2xl">
            {payState === "waiting" ? (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F4E7]">
                  <Smartphone className="h-7 w-7 text-[#2E7D32]" />
                </div>
                <h3 className="mt-5 font-display text-3xl text-espresso-900">Check your phone</h3>
                <p className="mt-2 text-sm text-espresso-700">
                  We&apos;ve sent an M-Pesa prompt to <strong className="text-espresso-900">{phone}</strong>. Enter your M-Pesa PIN to pay{" "}
                  <strong className="text-espresso-900">{formatKES(total)}</strong>.
                </p>
                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-espresso-600">
                  <LoaderDark /> Waiting for payment…
                </div>
              </>
            ) : (
              <>
                <Link href="/" aria-label="Close" className="absolute right-4 top-4 text-espresso-500 hover:text-espresso-900">
                  <X className="h-5 w-5" />
                </Link>
                <CheckCircle2 className="mx-auto h-14 w-14 text-[#2E7D32]" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-3xl text-espresso-900">Thank you!</h3>
                <p className="mt-2 text-sm text-espresso-700">
                  Your order <strong className="text-espresso-900">{orderRef}</strong> is confirmed. We&apos;ll send delivery updates to {phone}.
                </p>
                <div className="mt-6 flex flex-col gap-2">
                  {firstname ? (
                    <Link href={`/customer/orders/${orderRef}/details`} className="btn btn-dark">View my order</Link>
                  ) : (
                    <Link href="/register" className="btn btn-dark">Create an account</Link>
                  )}
                  <Link href="/products" className="btn btn-outline">Continue shopping</Link>
                  <a
                    href={`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(`Hi Matchella! About my order ${orderRef}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                  >
                    Questions? WhatsApp us
                  </a>
                </div>
              </>
            )}
            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.1em] text-espresso-500">Demo · no money is charged</p>
          </div>
        </div>
      )}
    </div>
  );
}
