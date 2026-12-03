import { Suspense } from "react";
import SuccessClient from "@/components/SuccessClient";

export const dynamic = "force-dynamic";

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fbfbfb] flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-[#1d5cff] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <SuccessClient />
    </Suspense>
  );
}
