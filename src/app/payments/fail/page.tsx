import { Suspense } from "react";
import FailClient from "@/components/FailClient";

export const dynamic = "force-dynamic";

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fbfbfb] flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <FailClient />
    </Suspense>
  );
}
