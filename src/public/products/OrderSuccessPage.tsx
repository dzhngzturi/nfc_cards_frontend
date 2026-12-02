// src/pages/public/products/OrderSuccessPage.tsx
import React from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const OrderSuccessPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-emerald-50">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Card className="rounded-3xl border-slate-200 p-8 md:p-10 text-center">
          <div className="flex justify-center">
            <div className="rounded-2xl bg-emerald-600 text-white p-3">
              <CheckCircle2 size={26} />
            </div>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-5">
            Поръчката е приета 🎉
          </h1>

          <p className="text-slate-600 mt-2">
            Номер на поръчка: <span className="font-semibold text-slate-900">#{orderId}</span>
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/products">
              <Button className="rounded-2xl h-12">Към продуктите</Button>
            </Link>
            <Link to="/">
              <Button variant="outline" className="rounded-2xl h-12">Начало</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
