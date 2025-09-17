"use client";

import React, { useState, useEffect, FormEvent } from "react";
import { CreditCard, ArrowLeft, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import axios from "axios";

const paymentMethods = [
  {
    value: "bank_transfer",
    label: "Bank Transfer",
    icon: "🏦",
    description: "Transfer to property owner's bank account",
    processingTime: "1-2 business days verification",
  },
  {
    value: "mobile_money",
    label: "Mobile Money",
    icon: "📱",
    description: "CBE Birr, M-Birr, HelloCash",
    processingTime: "Instant verification with screenshot",
  },
];

type Owner = {
  name: string;
  bankName: string;
  bankAccount: string;
  phone: string;
};

type Property = {
  id: string;
  name: string;
  owner: Owner;
  address: string;
};

type Unit = {
  id: string;
  unitNumber: string;
  monthlyRent: number;
  deposit: number;
};

type Lease = {
  id: string;
  startDate: string;
  endDate: string;
  duration: string;
  paymentDueDate: number;
  lateFee: number;
  noticePeriod: number;
  tenantId?: number;
  unitId?: number;
};

export default function CompletePaymentPage() {
  const params = useParams() as {
    id?: string;
    unitId?: string;
    tenantId?: string;
  };
  const router = useRouter();
  const { toast } = useToast();
  const { tenantId } = useParams();

  const [property, setProperty] = useState<Property | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [lease, setLease] = useState<Lease | null>(null);
  const [owner, setOwner] = useState<Owner | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const [formData, setFormData] = useState({
    paymentMethod: "",
    referenceNumber: "",
    notes: "",
  });
  const [error, setError] = useState("");

  // Calculate total amount (rent + deposit) if data loaded
  const totalAmount = (unit?.monthlyRent ?? 0) + (unit?.deposit ?? 0);

  // Find selected payment method object
  const selectedMethod = paymentMethods.find(
    (m) => m.value === formData.paymentMethod
  );

  useEffect(() => {
    async function fetchLeaseData() {
      if (!params.id || !params.unitId) return;

      try {
        setFetchError("");
        console.log("Fetching property...");
        const token = localStorage.getItem("accessToken");
        console.log("Token:", token);

        const config = {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        };

        const propertyRes = await axios.get<Property>(
          `${process.env.NEXT_PUBLIC_API_URL}/properties/${params.id}`,
          config
        );
        console.log("Property fetched", propertyRes.data);

        const unitRes = await axios.get<Unit>(
          `${process.env.NEXT_PUBLIC_API_URL}/properties/${params.id}/units/${params.unitId}`,
          config
        );
        console.log("Unit fetched", unitRes.data);

        const leaseRes = await axios.get<Lease>(
          `${process.env.NEXT_PUBLIC_API_URL}/properties/${params.id}/units/${params.unitId}/lease`,
          config
        );
        console.log("Lease fetched", leaseRes.data);

        setProperty(propertyRes.data);
        setUnit(unitRes.data);
        setLease(leaseRes.data);
      } catch (error: unknown) {
        console.error(error);
        if (error instanceof Error) {
          setFetchError(error.message);
        } else {
          setFetchError("Failed to load lease information. Please try again.");
        }
      }
    }

    fetchLeaseData();
  }, [params.id, params.unitId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!formData.paymentMethod) {
      toast({
        title: "Error",
        description: "Please select a payment method.",
        variant: "destructive",
      });
      return;
    }

    if (!params.id || !params.unitId) {
      toast({
        title: "Error",
        description: "Invalid property or unit ID.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("accessToken") || "";

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };
      interface PaymentPayload {
        tenantId: number;
        leaseId?: string;
        propertyId: number;
        unitId: number;
        amount: number;
        paymentMethod: string;
        status: string;
        referenceNumber: string;
        notes: string;
        date: string;
      }

      const paymentPayload: PaymentPayload = {
        tenantId: Number(params.tenantId),
        propertyId: Number(params.id),
        unitId: Number(params.unitId),
        amount: totalAmount,
        paymentMethod: formData.paymentMethod,
        status: "paid",
        referenceNumber: formData.referenceNumber,
        notes: formData.notes,
        date: new Date().toISOString(),
      };

      if (lease?.id) {
        paymentPayload.leaseId = lease.id;
      }

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/properties/${params.id}/units/${params.unitId}/payment`,
        paymentPayload,
        config
      );

      toast({
        title: "Payment Submitted Successfully!",
        description: `Your payment of ${totalAmount.toLocaleString()} ETB has been submitted for verification.`,
      });

      router.push(`/dashboard/tenant/${tenantId}/payments`);
    } catch (error) {
      console.error(error);
      toast({
        title: "Payment Failed",
        description: "Failed to submit payment. Please try again.",
        variant: "destructive",
      });
      setError("Failed to submit payment. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (fetchError) {
    return (
      <DashboardLayout>
        <div className="p-4 text-center text-red-600">{fetchError}</div>
      </DashboardLayout>
    );
  }

  if (!property || !unit || !lease) {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-4">
        <div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
          <div className="w-full h-full bg-white rounded-full m-1"></div>
        </div>
        <p className="text-blue-600 text-sm font-medium animate-pulse">
          <span className="animate-bounce">...</span>
        </p>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-in fade-in duration-1000">
          <div className="flex items-center space-x-4 mb-6">
            <Button
              variant="outline"
              asChild
              className="border-emerald-300 hover:bg-emerald-50"
            >
              <Link
                href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/lease`}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Lease Agreement
              </Link>
            </Button>
          </div>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
              Complete Payment
            </h1>
            <p className="text-lg text-gray-600">
              Pay for Unit {unit.unitNumber} to finalize your lease
            </p>
            <p className="text-sm text-gray-500">
              Submit payment for first month rent and security deposit
            </p>
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="xl:col-span-2 space-y-8">
              {/* Payment Overview */}
              <div
                className="animate-in fade-in slide-in-from-left-4 duration-700 delay-300"
                style={{ animationFillMode: "forwards" }}
              >
                <Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-3 text-xl">
                      <Building className="h-6 w-6 text-emerald-600" />
                      <span>Payment Overview</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-500">
                          Property & Unit
                        </p>
                        <p className="text-lg font-semibold text-gray-900">
                          {property.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          Unit {unit.unitNumber}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-500">
                          Payment Breakdown
                        </p>
                        <p className="text-sm text-gray-600">
                          Rent: {unit.monthlyRent.toLocaleString()} ETB
                        </p>
                        <p className="text-sm text-gray-600">
                          Deposit: {unit.deposit.toLocaleString()} ETB
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-500">
                          Total Amount
                        </p>
                        <p className="text-2xl font-bold text-emerald-600">
                          {totalAmount.toLocaleString()} ETB
                        </p>
                        <p className="text-sm text-gray-600">Due immediately</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Payment Method Selection */}
              <div
                className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
                style={{ animationFillMode: "forwards" }}
              >
                <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-gray-900">
                      Payment Method
                    </CardTitle>
                    <CardDescription>
                      Choose how you want to make your payment
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <RadioGroup
                      value={formData.paymentMethod}
                      onValueChange={(value) =>
                        setFormData({ ...formData, paymentMethod: value })
                      }
                    >
                      <div className="space-y-4">
                        {paymentMethods.map((method) => (
                          <div
                            key={method.value}
                            className="flex items-center space-x-3"
                          >
                            <RadioGroupItem
                              value={method.value}
                              id={method.value}
                            />
                            <Label
                              htmlFor={method.value}
                              className="flex-1 cursor-pointer"
                            >
                              <div className="flex items-center space-x-4 p-4 rounded-xl border-2 border-gray-200 hover:border-emerald-300 transition-colors">
                                <span className="text-3xl">{method.icon}</span>
                                <div className="flex-1">
                                  <p className="font-semibold text-gray-900">
                                    {method.label}
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    {method.description}
                                  </p>
                                  <p className="text-xs text-emerald-600 font-medium">
                                    {method.processingTime}
                                  </p>
                                </div>
                              </div>
                            </Label>
                          </div>
                        ))}
                      </div>
                    </RadioGroup>

                    {selectedMethod && owner && (
                      <div className="mt-6 p-4 rounded-xl bg-blue-50 border border-blue-200">
                        <h4 className="font-semibold text-blue-800 mb-2">
                          Payment Instructions for {selectedMethod.label}
                        </h4>

                        {selectedMethod.value === "bank_transfer" && (
                          <div className="text-blue-700 text-sm space-y-1">
                            <p>• Bank: {owner?.bankName}</p>
                            <p>• Account Name: {owner?.name}</p>
                            <p>• Account Number: {owner?.bankAccount}</p>
                            <p>• Amount: {totalAmount.toLocaleString()} ETB</p>
                            <p>
                              • Reference: Unit {unit.unitNumber} -{" "}
                              {property.name}
                            </p>
                          </div>
                        )}

                        {selectedMethod.value === "mobile_money" && (
                          <div className="text-blue-700 text-sm space-y-1">
                            <p>• CBE Birr: {owner?.phone}</p>
                            <p>• M-Birr: {owner?.phone}</p>
                            <p>• Amount: {totalAmount.toLocaleString()} ETB</p>
                            <p>
                              • Reference: Unit {unit.unitNumber} - Your Name
                            </p>
                            <p>
                              • Please take a screenshot of the transaction for
                              verification
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label
                          htmlFor="referenceNumber"
                          className="text-sm font-semibold text-gray-700"
                        >
                          Transaction Reference Number
                        </Label>
                        <Input
                          id="referenceNumber"
                          placeholder="Enter transaction reference or receipt number"
                          className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
                          value={formData.referenceNumber}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              referenceNumber: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label
                          htmlFor="notes"
                          className="text-sm font-semibold text-gray-700"
                        >
                          Payment Notes (Optional)
                        </Label>
                        <Textarea
                          id="notes"
                          placeholder="Any additional information about the payment..."
                          className="min-h-20 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
                          value={formData.notes}
                          onChange={(e) =>
                            setFormData({ ...formData, notes: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Sidebar */}
            <div className="xl:col-span-1 space-y-8">
              {/* Payment Summary */}
              <div
                className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
                style={{ animationFillMode: "forwards" }}
              >
                <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-gray-900">
                      Payment Summary
                    </CardTitle>
                    <CardDescription>Final payment breakdown</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">
                          First Month Rent:
                        </span>
                        <span className="font-semibold">
                          {unit.monthlyRent.toLocaleString()} ETB
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">
                          Security Deposit:
                        </span>
                        <span className="font-semibold">
                          {unit.deposit.toLocaleString()} ETB
                        </span>
                      </div>

                      <div className="border-t pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-bold text-gray-900">
                            Total Amount:
                          </span>
                          <span className="text-2xl font-bold text-emerald-600">
                            {totalAmount.toLocaleString()} ETB
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                      <h4 className="font-semibold text-emerald-800 mb-2">
                        ✓ Lease Agreement Signed
                      </h4>
                      <p className="text-emerald-700 text-sm">
                        Your digital lease agreement has been successfully
                        signed and is now active.
                      </p>
                    </div>

                    <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                      <h4 className="font-semibold text-yellow-800 mb-2">
                        Payment Verification
                      </h4>
                      <ul className="text-yellow-700 text-sm space-y-1">
                        <li>• Payment verification: 1-24 hours</li>
                        <li>• SMS confirmation upon verification</li>
                        <li>• Key collection details will be sent</li>
                        <li>• Move-in inspection scheduled</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div
            className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1200"
            style={{ animationFillMode: "forwards" }}
          >
            <div className="flex justify-end space-x-4 mt-8">
              <Button
                type="button"
                variant="outline"
                asChild
                className="border-gray-300 hover:bg-gray-50"
              >
                <Link
                  href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/lease`}
                >
                  Back to Lease
                </Link>
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-3">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Processing Payment...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-3">
                    <CreditCard className="h-5 w-5" />
                    <span>Submit Payment</span>
                  </div>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
