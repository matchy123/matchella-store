'use client';

import { sizeLabel } from '@/lib/sizes';
import { Form, FormField, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from '@/components/ui/ProductImage';
import Link from "next/link";
import { z } from "zod";
import { Lock, Smartphone, CheckCircle2, X, AlertCircle, Clock } from "lucide-react";
import Loader from "../ui/loaders/Loader";
import LoaderDark from "../ui/loaders/LoaderDark";
import { shippingFormSchema } from "@/lib/shippingSchema";
import { KENYAN_COUNTIES } from "@/constants/states";
import { MpesaMark } from "@/components/ui/PaymentMarks";
import { formatKES } from "@/lib/format";
import { deliveryFeeFor, deliveryTimeFor } from "@/lib/delivery";
import { KENYAN_PHONE_REGEX } from "@/lib/phone";
import { getMe } from "@/services/order";
import { checkoutStatus, retryCheckout, startCheckout } from "@/services/checkout";
import { getCart } from "@/services/cart";
import useCartStore from "@/store/cartStore";
import useFirstNameStore from "@/store/usernameStore";
import { siteConfig } from "@/lib/site";
import { whatsappOrderLink, whatsappPaidOrderLink } from "@/lib/whatsappOrder";
import { FaWhatsapp } from "react-icons/fa";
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
type PayState = "idle" | "sending" | "waiting" | "failed" | "expired" | "paid";

const inputBase =
  "h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 shadow-none transition-colors placeholder:text-espresso-900/35 focus-visible:border-espresso-900 focus-visible:ring-0";
const labelClass = "mb-2 block text-xs font-bold text-espresso-900";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-espresso-900/10 bg-white/60 p-5 sm:p-7">
      <h2 className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.12em] text-butter-600">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-espresso-900 text-[11px] text-cream">{n}</span>
        {title}
      </h2>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

const apiError = (err: any, fallback: string) => err?.response?.data?.message || fallback;

// "Diko Dido Ali" -> { firstName: "Diko", lastName: "Dido Ali" }
function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") || parts[0] };
}

export default function ShippingAddressForm({ cart }: { cart: Cart }) {
  const [payState, setPayState] = useState<PayState>("idle");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [holdUntil, setHoldUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [retryPhone, setRetryPhone] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [otherPayPhone, setOtherPayPhone] = useState(false); // pay from a different M-Pesa number
  const { setGlobalCart } = useCartStore();
  const { firstname } = useFirstNameStore();
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(shippingFormSchema),
    defaultValues: {
      fullname: "",
      phonenumber: "",
      payphone: "",
      email: "",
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
        if (!v.fullname) form.setValue("fullname", `${user.firstname} ${user.lastname}`.trim());
        if (!v.phonenumber && user.phoneNumber) form.setValue("phonenumber", user.phoneNumber);
        if (!v.email && user.email) form.setValue("email", user.email);
      })
      .catch(() => {});
  }, [firstname, form]);

  const county = form.watch("state");
  const deliveryFee = deliveryFeeFor(county, cart.subtotal); // 0 = free, null = confirmed after ordering
  const total = cart.subtotal; // delivery is paid separately
  const deliveryPhone = form.watch("phonenumber");
  // the number the prompt goes to: the delivery phone, unless they chose a different one
  const effectivePayPhone = (otherPayPhone && form.watch("payphone")?.trim()) ? form.watch("payphone")!.trim() : deliveryPhone;

  // countdown for the 5-minute hold
  useEffect(() => {
    if (payState !== "waiting" && payState !== "failed") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [payState]);

  const stopPolling = () => {
    if (pollRef.current) clearTimeout(pollRef.current);
    pollRef.current = null;
  };

  const poll = useCallback(
    (ref: string) => {
      stopPolling();
      pollRef.current = setTimeout(async () => {
        try {
          const s = await checkoutStatus(ref);
          setMessage(s.message);
          if (s.holdUntil) setHoldUntil(new Date(s.holdUntil).getTime());
          if (s.state === "paid") {
            setReceipt(s.receipt ?? null);
            setPayState("paid");
            getCart().then((res) => setGlobalCart(res.cart)).catch(() => {});
            return;
          }
          if (s.state === "failed") return setPayState("failed");
          if (s.state === "expired") return setPayState("expired");
        } catch {
          /* network hiccup: keep trying */
        }
        poll(ref);
      }, 3000);
    },
    [setGlobalCart]
  );

  useEffect(() => stopPolling, []);

  const onSubmit = async (values: FormValues) => {
    const { firstName, lastName } = splitName(values.fullname);
    // pay with the delivery number unless a different one was entered
    const payWith = otherPayPhone && values.payphone?.trim() ? values.payphone.trim() : values.phonenumber;
    setPayState("sending");
    try {
      const res = await startCheckout(
        {
          firstName,
          lastName,
          phoneNumber: values.phonenumber,
          address: values.address,
          city: values.city,
          state: values.state,
          postalCode: values.postalCode,
          country: "Kenya",
          email: values.email || undefined,
        },
        payWith
      );
      setReference(res.reference);
      setHoldUntil(new Date(res.holdUntil).getTime());
      setRetryPhone(payWith);
      setMessage(res.message);
      if (!res.promptSent) {
        setPayState("failed");
        return;
      }
      setPayState("waiting");
      poll(res.reference);
    } catch (err: any) {
      toast.error(apiError(err, "We couldn't start the payment. Please try again."));
      setPayState("idle");
    }
  };

  async function onRetry() {
    if (!KENYAN_PHONE_REGEX.test(retryPhone.replace(/\s+/g, ""))) {
      toast.error("Enter a valid M-Pesa number, e.g. 0712 345 678");
      return;
    }
    setRetrying(true);
    try {
      const res = await retryCheckout(reference, retryPhone);
      setHoldUntil(new Date(res.holdUntil).getTime());
      setMessage(res.message);
      setPayState("waiting");
      poll(reference);
    } catch (err: any) {
      const status = err?.response?.status;
      toast.error(apiError(err, "We couldn't send a new prompt."));
      if (status === 410) setPayState("expired");
    } finally {
      setRetrying(false);
    }
  }

  function closeModal() {
    stopPolling();
    setPayState("idle");
  }

  const secondsLeft = holdUntil ? Math.max(0, Math.floor((holdUntil - now) / 1000)) : 0;
  const holdLabel = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[1fr_400px]">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <Step n={1} title="Your details">
            <FormField
              control={form.control}
              name="fullname"
              render={({ field }) => (
                <div>
                  <label className={labelClass}>Full name</label>
                  <Input type="text" autoComplete="name" {...field} placeholder="e.g. Diko Dido" className={inputBase} />
                  <FormMessage className="pt-2 text-xs text-red-600" />
                </div>
              )}
            />
            <FormField
              control={form.control}
              name="phonenumber"
              render={({ field }) => (
                <div>
                  <label className={labelClass}>Phone number</label>
                  <Input type="tel" inputMode="tel" autoComplete="tel" {...field} placeholder="0712 345 678" className={inputBase} />
                  <p className="pt-2 text-xs text-espresso-600">For delivery updates and your M-Pesa prompt.</p>
                  <FormMessage className="pt-1 text-xs text-red-600" />
                </div>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <div>
                  <label className={labelClass}>Email <span className="font-normal text-espresso-500">(optional)</span></label>
                  <Input type="email" autoComplete="email" {...field} disabled={!!firstname} placeholder="you@example.com" className={inputBase} />
                  <FormMessage className="pt-1 text-xs text-red-600" />
                </div>
              )}
            />
          </Step>

          <Step n={2} title="Delivery address">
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
                    <Input type="text" autoComplete="address-level2" {...field} placeholder="e.g. Kilimani" className={inputBase} />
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
            <div className="rounded-xl bg-oat-100 px-4 py-3.5 text-sm text-espresso-800">
              {deliveryFee === 0 ? (
                <p><strong className="text-espresso-900">Free delivery</strong> in Nairobi · {deliveryTimeFor(county)}</p>
              ) : (
                <p>
                  <strong className="text-espresso-900">Delivery is arranged after your order.</strong> We&apos;ll contact you with the cost and
                  timing ({deliveryTimeFor(county)} as a guide). You pay delivery separately to our till.
                  {cart.subtotal < siteConfig.freeDeliveryThreshold && (
                    <> Nairobi orders over {formatKES(siteConfig.freeDeliveryThreshold)} get free delivery.</>
                  )}
                </p>
              )}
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
              <Smartphone className="hidden h-5 w-5 shrink-0 text-espresso-600 min-[360px]:block" />
            </div>

            {!otherPayPhone ? (
              <div className="rounded-xl bg-oat-100 px-4 py-3.5 text-sm text-espresso-800">
                <p>
                  The M-Pesa prompt goes to{" "}
                  <strong className="text-espresso-900">{deliveryPhone?.trim() ? deliveryPhone : "your phone number above"}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setOtherPayPhone(true)}
                  className="mt-1 text-xs font-bold text-espresso-900 underline underline-offset-4"
                >
                  Pay from a different M-Pesa number
                </button>
              </div>
            ) : (
              <FormField
                control={form.control}
                name="payphone"
                render={({ field }) => (
                  <div>
                    <div className="flex items-center justify-between">
                      <label className={labelClass}>M-Pesa number to pay with</label>
                      <button
                        type="button"
                        onClick={() => {
                          setOtherPayPhone(false);
                          form.setValue("payphone", "");
                          form.clearErrors("payphone");
                        }}
                        className="mb-2 text-xs text-espresso-600 underline underline-offset-4 hover:text-espresso-900"
                      >
                        Use my number
                      </button>
                    </div>
                    <Input type="tel" inputMode="tel" {...field} placeholder="0712 345 678" className={inputBase} autoFocus />
                    <p className="pt-2 text-xs text-espresso-600">The prompt goes to this phone instead.</p>
                    <FormMessage className="pt-1 text-xs text-red-600" />
                  </div>
                )}
              />
            )}
            <p className="text-sm text-espresso-700">
              Tap Pay and enter your M-Pesa PIN on the prompt to complete your order. We hold your items for 5 minutes while you pay.
            </p>
          </Step>

          <button type="submit" disabled={cart.subtotal === 0 || payState !== "idle"} className="btn btn-butter min-h-14 w-full px-4 text-center text-xs leading-tight tracking-[0.1em] sm:tracking-[0.14em]">
            {payState === "sending" ? <Loader /> : <><Lock className="h-3.5 w-3.5 shrink-0" /> <span>Pay {formatKES(total)}<span className="hidden min-[360px]:inline"> with M-Pesa</span></span></>}
          </button>
          <p className="text-center text-xs text-espresso-600">
            Questions, or rather order in a chat?{" "}
            <a
              href={whatsappOrderLink(cart.items, cart.subtotal)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-espresso-900 underline underline-offset-4"
            >
              <FaWhatsapp className="h-3.5 w-3.5" /> Chat with us on WhatsApp
            </a>
          </p>
        </form>
      </Form>

      {/* Summary */}
      <aside className="lg:sticky lg:top-28 lg:h-fit">
        <div className="rounded-3xl bg-oat-100 p-6 sm:p-7">
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-butter-600">Order summary</h2>
          <ul className="mt-5 space-y-4">
            {cart.items.map((item, index) => (
              <li key={index} className="flex gap-3">
                <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {item.product.images?.[0] && <Image src={item.product.images[0]} alt={item.product.name} fill sizes="64px" className="object-cover" />}
                  <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-espresso-900 px-1 text-[10px] font-bold text-cream">
                    {item.quantity}
                  </span>
                </div>
                {/* phones: name, details, then price underneath, so the name gets the full width; wider screens: price on the right */}
                <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:justify-between sm:gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-snug text-espresso-900">{item.product.name}</p>
                    <p className="mt-0.5 text-xs text-espresso-600">{item.color} · {sizeLabel(item.size)}</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-espresso-900 sm:font-normal">{formatKES(item.subtotal)}</p>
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
              <dt>Delivery</dt>
              <dd className="text-espresso-900">{deliveryFee === 0 ? "Free" : "Confirmed after ordering"}</dd>
            </div>
            <div className="flex justify-between border-t border-espresso-900/10 pt-4 text-base font-bold text-espresso-900">
              <dt>Pay now</dt>
              <dd>{formatKES(total)}</dd>
            </div>
          </dl>
        </div>
      </aside>

      {/* M-Pesa payment progress */}
      {payState !== "idle" && payState !== "sending" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-espresso-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl bg-cream p-8 text-center shadow-2xl">
            {payState !== "paid" && (
              <button onClick={closeModal} aria-label="Close" className="absolute right-4 top-4 text-espresso-500 hover:text-espresso-900">
                <X className="h-5 w-5" />
              </button>
            )}

            {payState === "waiting" && (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F4E7]">
                  <Smartphone className="h-7 w-7 text-[#2E7D32]" />
                </div>
                <h3 className="mt-5 font-display text-3xl text-espresso-900">Check your phone</h3>
                <p className="mt-2 text-sm text-espresso-700">
                  We sent an M-Pesa prompt to <strong className="text-espresso-900">{retryPhone || effectivePayPhone}</strong>. Enter your M-Pesa PIN to pay{" "}
                  <strong className="text-espresso-900">{formatKES(total)}</strong>.
                </p>
                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-espresso-600">
                  <LoaderDark /> Waiting for payment…
                </div>
                <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-espresso-500">
                  <Clock className="h-3 w-3" /> Items held for {holdLabel} · Order {reference}
                </p>
              </>
            )}

            {payState === "failed" && (
              <>
                <AlertCircle className="mx-auto h-12 w-12 text-red-600" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-3xl text-espresso-900">Payment not completed</h3>
                <p className="mt-2 text-sm text-espresso-700">{message}</p>
                <label htmlFor="retry-phone" className="mb-2 mt-6 block text-left text-xs font-bold text-espresso-900">M-Pesa number</label>
                <input
                  id="retry-phone"
                  type="tel"
                  value={retryPhone}
                  onChange={(e) => setRetryPhone(e.target.value)}
                  className="h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
                />
                <button onClick={onRetry} disabled={retrying || secondsLeft === 0} className="btn btn-butter mt-4 h-12 w-full">
                  {retrying ? <Loader /> : "Try again"}
                </button>
                <p className="mt-3 text-[11px] text-espresso-500">Items held for {holdLabel}</p>
              </>
            )}

            {payState === "expired" && (
              <>
                <Clock className="mx-auto h-12 w-12 text-espresso-500" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-3xl text-espresso-900">Time ran out</h3>
                <p className="mt-2 text-sm text-espresso-700">{message || "This checkout expired before payment. Your bag is still saved."}</p>
                <button onClick={closeModal} className="btn btn-butter mt-6 h-12 w-full">Check out again</button>
              </>
            )}

            {payState === "paid" && (
              <>
                <CheckCircle2 className="mx-auto h-14 w-14 text-[#2E7D32]" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-3xl text-espresso-900">Thank you!</h3>
                <p className="mt-2 text-sm text-espresso-700">
                  Payment received for order <strong className="text-espresso-900">{reference}</strong>.
                  {receipt && <> M-Pesa receipt <strong className="text-espresso-900">{receipt}</strong>.</>}
                </p>
                <p className="mt-2 text-sm text-espresso-700">
                  {deliveryFee === 0 ? "Your Nairobi delivery is free. " : "We'll contact you soon with the delivery cost and timing. "}
                  We&apos;ll keep you updated on {deliveryPhone}.
                </p>
                <p className="mt-4 rounded-xl bg-oat-100 px-3 py-2.5 text-xs text-espresso-800">
                  <strong>Last step:</strong> send us your order on WhatsApp so we can arrange your delivery.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={whatsappPaidOrderLink({
                      reference,
                      receipt,
                      total,
                      items: cart.items,
                      name: form.getValues("fullname"),
                      phone: deliveryPhone,
                      town: form.getValues("city"),
                      county: form.getValues("state"),
                      address: form.getValues("address"),
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-butter"
                  >
                    <FaWhatsapp className="h-4 w-4" /> Send order on WhatsApp
                  </a>
                  {firstname ? (
                    <Link href={`/customer/orders/${reference}/details`} className="btn btn-outline">View my order</Link>
                  ) : (
                    <Link href="/products" className="btn btn-outline">Continue shopping</Link>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
