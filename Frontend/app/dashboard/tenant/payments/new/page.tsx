"use client";

import { useState,useEffect, FormEvent } from "react";
import {
	CreditCard,
	DollarSign,
	Calendar,
	Building,
	ArrowLeft,
	Save,
	User,
	Receipt,
	Smartphone,
	CreditCard as CardIcon,Upload
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter ,useSearchParams} from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import api from '@/lib/api';

const paymentMethods = [
	{
		value: "bank_transfer",
		label: "Bank Transfer",
		icon: "🏦",
		description: "Transfer to landlord's bank account",
		processingTime: "Instant verification",
	},
	{
		value: "mobile_money",
		label: "Mobile Money",
		icon: "📱",
		description: "CBE Birr, M-Birr, HelloCash",
		processingTime: "Instant verification",
	},
	{
		value: "cash",
		label: "Cash Payment",
		icon: "💵",
		description: "Pay directly to property manager",
		processingTime: "Manual verification required",
	},
];

type Owner = {
  id:number;
  firstname: string;
  lastname: string;
  bankName: string;
  bankAccount: string;
  phone: string;
  email:string;
};

type Lease = {
  id: string;
  startDate: string;
  endDate: string;
  rentAmount: string;
  status: string;
 unit: { id: number; unitNumber: string ,deposit:number,  monthlyRent:number;};
  noticePeriod: string;
  tenant: {
    id:number;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
    avatar:string;
    profileImage:string
    
  };
  property: {
    id: number;
    name: string;
    address: string;
    city: string;
    images: string[];
    ownerId?:number;
    totalUnits:number;
    monthlyRent:number;
    deposit: number;
  };

};
type Property = {
  owner: Owner;
  id: number;
  name: string;
  address: string;
  monthlyRent: number;
  deposit: number;
  yearBuilt: number;
  type: string;
  pricePerUnit: number;
  unit:Unit;
};
type Unit = {
  id: string;
  unitNumber: string;
  monthlyRent: number;
  deposit: number;
};
interface BusinessSetup {
  businessName: string;
  tinNumber: string;
  businessLicense: string;
  businessAddress: string;
  businessCity: string;
  businessPhone: string;
  businessEmail: string;
  bankName: string;
  bankAccount: string;
  vatRegistered: boolean;
  vatNumber: string;
  invoiceTerms: string;
  lateFeeDays: string;
  lateFeeAmount: string;
  invoiceFooter: string;
}
interface Payment {
  id: string;
  tenant: { id: string; profileImage?: string; firstname?: string; lastname?: string ,email:string,phone:string, occupation:string};
  tenantId: number;
  amount: number;
  dueDate: string;
  lease?: Lease;
  notes:string;
  receiptNumber:string
  paidDate: string | null;
  rejectionReason:string
 status: 'paid' | 'due' | 'overdue' | 'unpaid'| 'rejected'| 'pending' | string;
  paymentMethod: string | null;
  referenceNumber:string;
  lateFee:number;
  avatar?: string;
   breakdown?: {
    discount: number;
    otherFees?: number;
    [key: string]: number | undefined;
  };
}

export default function TenantMakePaymentPage() {
 const { toast } = useToast();
  const router = useRouter();
    const searchParams = useSearchParams();
  const paymentId = searchParams.get('id');
  const [property, setProperty] = useState<Property | null>(null);
  const [lease, setLease] = useState<Lease | null>(null);
    const [payments, setPayments] = useState<Payment[]>([])
	  const [ownerData, setOwnerData] = useState<Owner | null>(null);
		 const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [businessSetup, setBusinessSetup] = useState<BusinessSetup | null>(null);
	const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("")
	const [filterStatus, setFilterStatus] = useState("all") 
  const [formError, setFormError] = useState("");
  const [paymentData, setPaymentData] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    paymentMethod: '',
    referenceNumber: '',
    notes: '',
    amount: 0,
	 paymentType: 'rent' as 'rent' | 'sale',
    uploadedDocuments: [] as File[],
  });

  const selectedMethod = paymentMethods.find(
    (m) => m.value === formData.paymentMethod
  );

useEffect(() => {
    if (!paymentId) {
      setError('No payment ID provided.');
      setLoading(false);
      return;
    }

    const fetchPayment = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('accessToken');
        if (!token) throw new Error('No access token found');

        const response = await api.get<Payment>(`/tenant/payments/${paymentId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setPaymentData(response.data);
        setError(null);
      } catch (err) {
        setError('Failed to fetch payment details.');
        console.error(err);
        setPaymentData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPayment();
  }, [paymentId]);


useEffect(() => {
  async function fetchLeaseOwnerAndBusiness() {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setError("Authentication token not found.");
        setLoading(false);
        return;
      }

      // 1. Fetch leases
      const leaseRes = await api.get<Lease[]>("/tenant/leases", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!leaseRes.data || leaseRes.data.length === 0) {
        setError("No lease found for this tenant.");
        setLeaseData(null);
        setOwnerData(null);
        setBusinessSetup(null);
        setLoading(false);
        return;
      }

      const lease = leaseRes.data[0];
      setLeaseData(lease);

      // 2. Fetch owner by ID from lease
      const ownerId = lease.property?.ownerId;
      if (!ownerId) {
        setError("Owner ID not found in lease data.");
        setOwnerData(null);
        setBusinessSetup(null);
        setLoading(false);
        return;
      }

      const ownerRes = await api.get<Owner>(`/owners/${ownerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setOwnerData(ownerRes.data);

      // 3. Fetch business setup for tenant
      const businessRes = await api.get<BusinessSetup>("/tenant/business-setup", {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("Business setup response:", businessRes.data); // ✅ DEBUG
      setBusinessSetup(businessRes.data);

    } catch (err: unknown) {
      let message = "Failed to fetch data.";
      if (err instanceof Error) message = err.message;

      console.error("Fetch error:", err); // ✅ DEBUG

      setError(message);
      setLeaseData(null);
      setOwnerData(null);
      setBusinessSetup(null);
    } finally {
      setLoading(false);
    }
  }

  fetchLeaseOwnerAndBusiness();
}, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setFormData((prev) => ({
      ...prev,
      uploadedDocuments: [...prev.uploadedDocuments, ...files],
    }));
  };

  // Remove uploaded file
  const removeFile = (index: number) => {
    setFormData((prev) => {
      const newFiles = [...prev.uploadedDocuments];
      newFiles.splice(index, 1);
      return { ...prev, uploadedDocuments: newFiles };
    });
  };
	
const deposit = paymentData?.lease?.unit?.deposit !== undefined 
  ? Number(paymentData.lease.unit.deposit)  
  : Number(paymentData?.lease?.property?.deposit || 0);

const rentAmount = Number(paymentData?.lease?.rentAmount || 0);

const numericTotalAmount = deposit + rentAmount;

const totalamount = numericTotalAmount.toLocaleString();

const handleSubmit = async (e: FormEvent) => {
  e.preventDefault();

  if (!formData.paymentMethod || !formData.referenceNumber || !totalamount) {
    toast({
      title: 'Error',
      description: 'Please complete all required fields.',
      variant: 'destructive',
    });
    return;
  }

  if (formData.uploadedDocuments.length === 0) {
    toast({
      title: 'Error',
      description: 'Please upload at least one payment document.',
      variant: 'destructive',
    });
    return;
  }

  const paymentId = paymentData?.id;
const propertyId = paymentData?.lease?.property?.id;

  if (!paymentId) {
    toast({
      title: 'Error',
      description: 'Missing payment ID to update.',
      variant: 'destructive',
    });
    return;
  }

  if (!propertyId) {
    toast({
      title: 'Error',
      description: 'Missing property ID.',
      variant: 'destructive',
    });
    return;
  }

  setIsLoading(true);

  try {
    const token = localStorage.getItem('accessToken');
    if (!token) throw new Error('Missing access token');

    const formPayload = new FormData();
	formData.amount = numericTotalAmount;

    formPayload.append('propertyId', String(propertyId)); 
   formPayload.append('amount', numericTotalAmount.toString());
    formPayload.append('paymentMethod', formData.paymentMethod);
    formPayload.append('status', 'paid');
    formPayload.append('referenceNumber', formData.referenceNumber);
    formPayload.append('notes', formData.notes);
    formPayload.append('date', new Date().toISOString());

    formData.uploadedDocuments.forEach((file) => {
      formPayload.append('uploadedDocuments', file, file.name);
    });

    await api.patch(`/payments/${paymentId}`, formPayload, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
    });

    toast({
      title: 'Payment Updated!',
      description: `Payment of ${formData.amount.toLocaleString()} ETB was updated successfully.`,
    });

    router.push('/dashboard/tenant/payments');
  } catch (error: any) {
    console.error(error);
    const message =
      Array.isArray(error?.response?.data?.message)
        ? error.response.data.message.join(', ')
        : error?.response?.data?.message || 'Could not update payment. Try again.';

    toast({
      title: 'Update Failed',
      description: message,
      variant: 'destructive',
    });
  } finally {
    setIsLoading(false);
  }
};



  if (fetchError) {
    return <p className="text-red-600 text-center mt-8">{fetchError}</p>;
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
							<Link href="/dashboard/tenant/payments">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Payments
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
							Make Payment
						</h1>
						<p className="text-lg text-gray-600">
							Submit your rental payment securely
						</p>
						<p className="text-sm text-gray-500">
							Choose your preferred payment method and submit for verification
						</p>
{paymentData && (
  <p className="text-sm text-gray-500">
    Payment ID: {paymentData.id}
  </p>
)}


					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-8">
							{/* Payment Information */}
							<div
								className="animate-in fade-in slide-in-from-left-4 duration-700 delay-300"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Payment Information
										</CardTitle>
										<CardDescription>
											Enter your payment details
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-6">
										{formError && (
  <Alert variant="destructive">
    <AlertDescription>{formError}</AlertDescription>
  </Alert>
)}


										<div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
											<div className="flex items-center space-x-3 mb-3">
												<Building className="h-5 w-5 text-emerald-600" />
												<h4 className="font-semibold text-emerald-800">
													Your Rental Information
												</h4>
											</div>
											<div className="grid grid-cols-2 gap-4 text-sm">
												<div>
													<p className="text-emerald-700 font-medium">
														Property
													</p>
													<p className="text-emerald-600">
														 {paymentData?.lease?.property?.name}{' '}
													</p>
												</div>
												<div>
													<p className="text-emerald-700 font-medium">Unit:</p>
													  <p className="text-purple-700 font-medium text-xs">
    Unit {' '}
    {paymentData?.lease?.property?.totalUnits === 0
      ? 'Standalone Homes'
      : paymentData?.lease?.unit?.unitNumber ?? ''}{' '}
    <span className="ml-2 mt-1 inline-block px-3 py-1 text-xs text-purple-600 bg-purple-100 border border-purple-200 rounded-full shadow-sm">
      Unit ID:{' '}
      {paymentData?.lease?.property?.totalUnits === 0
        ? 'No Unit ID Available'
        : paymentData?.lease?.unit?.id ?? ''}
    </span>
  </p>
												</div>
											<div>
  <p className="text-emerald-700 font-medium">Monthly Rent</p>
  <p className="text-emerald-600">
    {paymentData?.lease?.rentAmount
      ? Number(paymentData.lease.rentAmount).toLocaleString()
      : paymentData?.lease?.unit?.monthlyRent
      ? Number(paymentData.lease.unit.monthlyRent).toLocaleString()
      : paymentData?.lease?.property?.monthlyRent
      ? Number(paymentData.lease.property.monthlyRent).toLocaleString()
      : 'N/A'} ETB
  </p>
</div>

						<div>
													
  <div className="text-sm space-y-1">
    <div>{paymentData?.dueDate ? new Date(paymentData.dueDate).toLocaleDateString() : "—"}</div>

    {paymentData?.dueDate && paymentData?.status !== 'paid' && (() => {
      const daysDiff = Math.ceil(
        (new Date(paymentData?.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      if (daysDiff >= 0 && daysDiff <= 10) {
        return (
          <p className="text-xs text-red-600 font-medium">
            Due in {daysDiff} day{daysDiff === 1 ? '' : 's'}
          </p>
        );
      }

      if (daysDiff < 0) {
        return (
          <p className="text-xs text-red-600 font-medium">
            Overdue by {Math.abs(daysDiff)} day{Math.abs(daysDiff) === 1 ? '' : 's'}
          </p>
        );
      }

      return null;
    })()}
  </div>

												</div>
											</div>
										</div>

										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
<div className="space-y-2">
  <Label htmlFor="amount" className="text-sm font-semibold text-gray-700">
    Payment Amount (ETB) *
  </Label>
  <div className="relative">
    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
    <Input
      id="amount"
      type="text"                   
      placeholder="18000"
      className="pl-10 h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500 bg-gray-100 cursor-not-allowed"
      value={totalamount}          
      readOnly
    />
  </div>
</div>


											<div className="space-y-2">
  <Label htmlFor="paymentType" className="text-sm font-semibold text-gray-700">
    Payment Type
  </Label>
  <Select
    value={formData.paymentType}
    onValueChange={(value) =>
      setFormData({ ...formData, paymentType: value as "rent" | "sale" })
    }
  >
    <SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500">
      <SelectValue placeholder="Select Payment Type" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="rent">Rent</SelectItem>
      <SelectItem value="sale">Sale</SelectItem>
    </SelectContent>
  </Select>
</div>

										</div>

										<div className="space-y-2">
											<Label
												htmlFor="referenceNumber"
												className="text-sm font-semibold text-gray-700"
											>
												Reference Number (Optional)
											</Label>
											<Input
												id="referenceNumber"
												placeholder="Transaction reference or receipt number"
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
												placeholder="Any additional information about this payment..."
												className="min-h-20 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
												value={formData.notes}
												onChange={(e) =>
													setFormData({ ...formData, notes: e.target.value })
												}
											/>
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
									<CardContent>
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

									{selectedMethod && (
											<div className="mt-6 p-4 rounded-xl bg-blue-50 border border-blue-200">
												<h4 className="font-semibold text-blue-800 mb-2">
													Payment Instructions for {selectedMethod.label}
												</h4>
												{selectedMethod.value === "bank_transfer" && (
													<div className="text-blue-700 text-sm space-y-1">
														<p>• Business Bank: {businessSetup?.bankName || 'N/A'}</p>
														<p>• Account Name: {businessSetup?.businessName}</p>
														<p>• Account Number: {businessSetup?.bankAccount}</p>
														<p>• Reference:   {paymentData?.lease?.property?.name}</p>
													</div>
												)}
												{selectedMethod.value === "mobile_money" && (
													<div className="text-blue-700 text-sm space-y-1">
														<p>• CBE Birr: {businessSetup?.businessPhone}</p>
														<p>• M-Birr: {businessSetup?.businessPhone}</p>
														<p>• Reference:   {paymentData?.lease?.property?.name}</p>
														<p>• Send screenshot of transaction as proof</p>
													</div>
												)}
												{selectedMethod.value === "cash" && (
													<div className="text-blue-700 text-sm space-y-1">
														<p>
															• Contact property manager to arrange cash payment
														</p>
														<p>• Phone: {businessSetup?.businessPhone}</p>
														<p>• Ensure you receive a proper receipt</p>
														<p>• Payment verification may take 24-48 hours</p>
													</div>
												)}
											</div>
										)}
									</CardContent>
								</Card>
							</div>
								{/* Document Upload */}
														<div
															className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
															style={{ animationFillMode: "forwards" }}
														>
															<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
																<CardHeader>
																	<CardTitle className="text-xl font-bold text-gray-900">
																		Upload Payment transaction(TX)
																	</CardTitle>
																	<CardDescription>
																		upload a screenshot or document of the transaction (TX) as confirmation of your payment.
																	</CardDescription>
																</CardHeader>
																<CardContent className="space-y-6">
																	<div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-emerald-400 transition-colors">
																		<Upload className="mx-auto h-10 w-10 text-gray-400 mb-3" />
																		<div className="space-y-2">
																			<p className="text-sm font-medium text-gray-700">
																				Upload Supporting Documents
																			</p>
																			<p className="text-xs text-gray-500">
																				payment transaction(, bank statements PDF, JPG, PNG)
																			</p>
																			<input
																				type="file"
																				id="documents"
																				accept=".pdf,.jpg,.jpeg,.png"
																				multiple
																				onChange={handleFileUpload}
																				className="hidden"
																			/>
																			<Button
																				type="button"
																				variant="outline"
																				onClick={() =>
																					document.getElementById("documents")?.click()
																				}
																				className="border-emerald-300 hover:bg-emerald-50"
																			>
																				<Upload className="h-4 w-4 mr-2" />
																				Choose Documents
																			</Button>
																		</div>
																	</div>
							
																	{formData.uploadedDocuments.length > 0 && (
																		<div>
																			<p className="text-sm font-medium text-gray-700 mb-3">
																				Uploaded Documents (
																				{formData.uploadedDocuments.length})
																			</p>
																			<div className="space-y-2">
																				{formData.uploadedDocuments.map((doc, index) => (
																					<div
																						key={index}
																						className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
																					>
																						<span className="text-sm text-gray-700">
																							{doc.name}
																						</span>
																						<Badge className="bg-emerald-100 text-emerald-800">
																							Uploaded
																						</Badge>
																					</div>
																				))}
																			</div>
																		</div>
																	)}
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
										<CardDescription>
											Review your payment details
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-4">
										<div className="space-y-3">
											<div className="flex justify-between items-center">
												<span className="text-sm text-gray-600">
													Payment Amount:
												</span>
												<span className="font-semibold text-lg">
  <p className="text-gray-600">
    {paymentData?.lease?.rentAmount
      ? Number(paymentData.lease.rentAmount).toLocaleString()
      : paymentData?.lease?.unit?.monthlyRent
      ? Number(paymentData.lease.unit.monthlyRent).toLocaleString()
      : paymentData?.lease?.property?.monthlyRent
      ? Number(paymentData.lease.property.monthlyRent).toLocaleString()
      : 'N/A'} ETB
  </p> 
</span>

											</div>

											<div className="flex justify-between items-center">
												<span className="text-sm text-gray-600">
													Payment Type:
												</span>
												<Badge className="bg-blue-100 text-blue-800">
													{formData.paymentType === "rent"
														? "Monthly Rent"
														: formData.paymentType}
												</Badge>
											</div>

											<div className="flex justify-between items-center">
												<span className="text-sm text-gray-600">Due Date:</span>
  <p className="text-sm text-yellow-600 font-medium">
   {paymentData?.dueDate}
  </p>
											</div>

<div className="border-t pt-3">
  <div className="flex justify-between items-center">
    <span className="text-lg font-semibold text-gray-900">
      Total Amount:
    </span>
    <span className="font-semibold text-lg">
      {totalamount} ETB
    </span>
  </div>
</div>



										</div>

										<div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200 mt-6">
											<h4 className="font-semibold text-yellow-800 mb-2">
												Important Notes
											</h4>
											<ul className="text-yellow-700 text-sm space-y-1">
												<li>
													• Payment verification may take 1-2 business days
												</li>
												<li>• Keep your payment receipt/screenshot</li>
												<li>• Contact landlord if payment is urgent</li>
												<li>• Late payments may incur additional fees</li>
											</ul>
										</div>
									</CardContent>
								</Card>
							</div>

						
						   {ownerData ? (
                <div
                  className="animate-in fade-in slide-in-from-right-4 duration-700 delay-800"
                  style={{ animationFillMode: "forwards" }}
                >
                  <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-3 text-xl">
                        <User className="h-6 w-6 text-purple-600" />
                        <span>Landlord Information</span>
                      </CardTitle>
                      <CardDescription>
                        Contact details for your property owner
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div className="flex items-center space-x-4 p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
                          <Avatar className="h-16 w-16 ring-4 ring-purple-200">
                            <AvatarImage src="https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=10" />
                            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold text-lg">
                              {ownerData.firstname.charAt(0)}
                              {ownerData.lastname.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-semibold text-md text-gray-900">
                              {ownerData.firstname} {ownerData.lastname}{" "}
                              <span
                                className="text-green-600 cursor-pointer hover:text-green-800 font-bold text-xs px-2 py-0.5 rounded-md transition-colors duration-200 inline-block"
                                role="button"
                                tabIndex={0}
                                onClick={() => alert(`Owner ID: ${ownerData.id}`)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    alert(`Owner ID: ${ownerData.id}`);
                                  }
                                }}
                              >
                                Landlord Owner ID: {ownerData.id}
                              </span>
                            </p>

                            <p className="text-sm text-gray-600">Property Owner</p>
                            <p className="text-sm text-purple-600 font-medium">
                              Akeray Properties
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                              <span className="text-emerald-600 font-bold">📞</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {ownerData.phone}
                              </p>
                              <p className="text-xs text-gray-500">Phone</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-blue-600 font-bold">📧</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {ownerData.email}
                              </p>
                              <p className="text-xs text-gray-500">Email</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center text-gray-500 mt-6">
                  Loading landlord info...
                </div>
              )}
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
								<Link href="/dashboard/tenant/payments">Cancel</Link>
							</Button>
							<Button
								type="submit"
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
								disabled={isLoading}
							>
								{isLoading ? (
									<div className="flex items-center space-x-3">
										<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
										<span>Submitting Payment...</span>
									</div>
								) : (
									<div className="flex items-center space-x-3">
										<Save className="h-5 w-5" />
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


