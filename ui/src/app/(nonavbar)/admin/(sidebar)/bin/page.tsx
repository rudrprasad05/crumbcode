import BinSection from "@/components/admin/bin/BinSection";
import { Loader2 } from "lucide-react";
import { Suspense } from "react";

export default function BinPage() {
  return (
    <Suspense fallback={<Loader2 className="animate-spin" />}>
      <BinSection />
    </Suspense>
  );
}
