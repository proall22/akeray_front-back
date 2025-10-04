"use client";

import { useState,useEffect } from "react";
import {
	FileText,
	Download,
	// Print,
	Calendar,
	User,
	Building,
	DollarSign,
	ArrowLeft,
	Receipt,
	Mail,
	Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";

import {
	generateInvoicePDF,
	printInvoice,
	createInvoiceFromData,
} from "@/lib/invoice-generator";
import api from "@/lib/api"; 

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

interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceType: "rent" | "sale";
  invoiceDate:string;
  createdAt:string
  paidDate?: string;
  property: { name: string; address?: string };
  unit?: { unitNumber: string };
  amount: number;
  vatAmount: number;
  totalAmount: number;
  date: string;
  dueDate: string;
  status: "generated" | "sent" | "paid" | "overdue";
  month: string;
  tenant: { firstname: string; lastname: string; phone: string; email: string };
  ownerId: number;
  owner:{ firstname: string; lastname: string; };
}

export default function 	TenantInvoiceDetailsPage() {
  const params = useParams();
  const invoiceId = params.id as string;

  const [invoiceData, setInvoiceData] = useState<Invoice | null>(null);
  const [ownerName, setOwnerName] = useState<{ firstname: string; lastname: string } | null>(null);
  const [businessSetup, setBusinessSetup] = useState<BusinessSetup | null>(null);
  const [loading, setLoading] = useState(true);

useEffect(() => {
  const fetchInvoiceAndBusiness = async () => {
    try {
      setLoading(true);

      const invoiceRes = await api.get<Invoice>(`/tenant/invoices/${invoiceId}`);
      setInvoiceData(invoiceRes.data);

      const businessRes = await api.get<BusinessSetup>(`/tenant/business-setup`);
      setBusinessSetup(businessRes.data);

      if (invoiceRes.data.ownerId) {
        const ownerRes = await api.get<{ firstname: string; lastname: string }>(
          `/owners/${invoiceRes.data.ownerId}`
        );
        setOwnerName(ownerRes.data);
      }

    } catch (err) {
      console.error(" Failed to fetch invoice, business setup, or owner info:", err);
    } finally {
      setLoading(false);
    }
  };

  fetchInvoiceAndBusiness();
}, [invoiceId]);


  const createInvoicePayload = () => {
	if (!invoiceData || !businessSetup) return null;

	return createInvoiceFromData({
	  invoiceNumber: invoiceData.id,
	  invoiceType: invoiceData.invoiceType === "rent" ? "rental" : invoiceData.invoiceType,
	  createdAt: invoiceData.createdAt ?? new Date().toISOString(),
	  customer: {
		name: `${invoiceData.tenant.firstname} ${invoiceData.tenant.lastname}`,
		phone: invoiceData.tenant.phone,
		email: invoiceData.tenant.email,
		address: invoiceData.property.address ?? "",
	  },
	  property: {
		name: invoiceData.property.name,
		unit: invoiceData.unit?.unitNumber ?? "Standalone Home",
		address: invoiceData.property.address ?? "",
	  },
	  amount: invoiceData.amount,
	  vatAmount: invoiceData.vatAmount,
	  total: invoiceData.totalAmount,
	  date: invoiceData.date,
	  dueDate: invoiceData.dueDate,
	  status: invoiceData.status ?? "paid",
	  month: invoiceData.month,
	  owner: {
		businessName: businessSetup.businessName,
		name: ownerName ? `${ownerName.firstname} ${ownerName.lastname}` : "Owner Name",
		tinNumber: businessSetup.tinNumber,
		phone: businessSetup.businessPhone,
		email: businessSetup.businessEmail,
		address: businessSetup.businessAddress,
		bankAccount: businessSetup.bankAccount,
		bankName: businessSetup.bankName,
	  },
	});
  };

  const handleDownloadPDF = () => {
	const payload = createInvoicePayload();
	if (!payload) return;
	generateInvoicePDF(payload);
  };

  const handlePrintInvoice = () => {
	const payload = createInvoicePayload();
	if (!payload) return;
	printInvoice(payload);
  };

if (loading) {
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

  if (!invoiceData || !businessSetup)   return (
	<div className="flex flex-col justify-center items-center h-64 space-y-4">
	  <div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
		<div className="w-full h-full bg-white rounded-full m-1"></div>
	  </div>
	  <p className="text-blue-600 text-sm font-medium animate-pulse">
		<span className="animate-bounce">...</span>
	  </p>
	</div>
  );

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
							<Link href="/dashboard/tenant/invoices">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Invoices
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Invoice Details
							</h1>
							<p className="text-lg text-gray-600">
								Complete invoice information and payment details
							</p>
							<p className="text-sm text-gray-500">
								Invoice ID: {invoiceData.id} •{" "}
								{invoiceData.month || "Purchase Invoice"}
							</p>
						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								onClick={handleDownloadPDF}
								className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
							>
								<Download className="h-4 w-4 mr-2" />
								Download PDF
							</Button>
							<Button
								variant="outline"
								onClick={handlePrintInvoice}
								className="border-blue-300 hover:bg-blue-50 bg-transparent"
							>
								{/* <Print className="h-4 w-4 mr-2" /> */}
								Print Invoice
							</Button>
						</div>
					</div>
				</div>

				{/* Invoice Overview */}
				<div
					className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<Receipt className="h-6 w-6 text-emerald-600" />
								<span>Invoice Overview</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
														<div className="space-y-2">
  <p className="text-sm font-medium text-gray-500">
    Invoice Number
  </p>
  <p className="text-sm text-gray-900 truncate overflow-hidden whitespace-nowrap">
    {invoiceData.id}
  </p>
  <Badge className="bg-blue-100 text-blue-800">
    {invoiceData.invoiceType === "rent" ? "Rental" : "Purchase"}
  </Badge>
</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Total Amount
									</p>
									<p className="text-3xl font-bold text-emerald-600">
										{invoiceData.totalAmount.toLocaleString()} ETB
									</p>
									<p className="text-sm text-gray-600">
										VAT: {(invoiceData.amount * 0.15).toLocaleString()} ETB
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Invoice Date
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{new Date(invoiceData.createdAt).toLocaleDateString()}
									</p>
									<p className="text-sm text-gray-600">
										Due: {new Date(invoiceData.dueDate).toLocaleDateString()}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Payment Status
									</p>
									<Badge className="bg-emerald-100 text-emerald-800 font-semibold text-lg px-4 py-2">
										{invoiceData.status}
									</Badge>
									{invoiceData.paidDate && (
										<p className="text-sm text-gray-600">
											Paid:{" "}
											{new Date(invoiceData.paidDate).toLocaleDateString()}
										</p>
									)}
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Invoice Details */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<FileText className="h-6 w-6 text-blue-600" />
									<span>Invoice Details</span>
								</CardTitle>
								<CardDescription>
									Detailed breakdown of charges and fees
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-6">
									{/* Property Information */}
									<div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100">
										<h3 className="font-semibold text-lg text-gray-900 mb-2">
											{invoiceData.property.name}
										</h3>
										{invoiceData.unit && (
											<p className="text-blue-600 font-medium">
												Unit {invoiceData.unit.unitNumber}
											</p>
										)}
																					<p className="text-xs text-blue-600">
  {new Date(invoiceData.createdAt).toLocaleString('default', { month: 'long' })}
</p>
									</div>

									{/* Invoice Breakdown */}
									<div className="space-y-4">
										<h4 className="font-semibold text-gray-900">
											Invoice Breakdown
										</h4>
										<div className="space-y-3">
											<div className="flex justify-between items-center p-3 rounded-xl bg-gray-50">
												<span className="text-sm font-medium text-gray-700">
													{invoiceData.invoiceType === "rent"
														? "Monthly Rent"
														: "Property Purchase"}
													:
												</span>
												<span className="font-semibold">
													{invoiceData.amount.toLocaleString()} ETB
												</span>
											</div>

											<div className="flex justify-between items-center p-3 rounded-xl bg-blue-50">
												<span className="text-sm font-medium text-blue-700">
													VAT (15%):
												</span>
												<span className="font-semibold text-blue-600">
													{(invoiceData.amount * 0.15).toLocaleString()} ETB
												</span>
											</div>

											<Separator />

											<div className="flex justify-between items-center p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-200">
												<span className="text-lg font-bold text-gray-900">
													Total Amount:
												</span>
												<span className="text-2xl font-bold text-emerald-600">
													{invoiceData.totalAmount.toLocaleString()} ETB
												</span>
											</div>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Owner Information & Payment Instructions */}
					<div className="space-y-8">
						{/* Owner Information */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-800"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="flex items-center space-x-3 text-xl">
										<User className="h-6 w-6 text-purple-600" />
										<span>Property Owner Information</span>
									</CardTitle>
									<CardDescription>
										Business details and contact information
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
											<h3 className="font-semibold text-lg text-gray-900 mb-2">
												{businessSetup.businessName}
											</h3>
											<p className="text-purple-600 font-medium">
  {ownerName ? `${ownerName.firstname} ${ownerName.lastname}` : "-"}
</p>

											<p className="text-sm text-gray-600 mt-1">
												TIN: {businessSetup.tinNumber}
											</p>
										</div>

										<div className="space-y-3">
											<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
												<div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
													<Phone className="h-5 w-5 text-emerald-600" />
												</div>
												<div>
													<p className="text-sm font-medium text-gray-900">
														{businessSetup.businessPhone}
													</p>
													<p className="text-xs text-gray-500">Phone</p>
												</div>
											</div>
											<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
												<div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
													<Mail className="h-5 w-5 text-blue-600" />
												</div>
												<div>
													<p className="text-sm font-medium text-gray-900">
														{businessSetup.businessEmail}
													</p>
													<p className="text-xs text-gray-500">Email</p>
												</div>
											</div>
											<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
												<div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
													<Building className="h-5 w-5 text-purple-600" />
												</div>
												<div>
													<p className="text-sm font-medium text-gray-900">
														{businessSetup.businessAddress}
													</p>
													<p className="text-xs text-gray-500">
														Business Address
													</p>
												</div>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>

					{/* Payment Instructions */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1000"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<DollarSign className="h-6 w-6 text-emerald-600" />
								<span>Payment Instructions</span>
							</CardTitle>
							<CardDescription>
								How the customer can make payment for this invoice
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								{[
									"Payment can be made via Bank Transfer or Mobile Money",
									"Bank Transfer: Commercial Bank of Ethiopia - Account: 1000123456789",
									"Mobile Money: CBE Birr, M-Birr to +251911123456",
									"Reference: INV-R-001 when making payment",
									"Late payment fee of 500 ETB applies after due date",
								].map((instruction, index) => (
									<div
										key={index}
										className="flex items-start space-x-3 p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-100"
									>
										<div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
											<span className="text-xs font-bold text-emerald-600">
												{index + 1}
											</span>
										</div>
										<p className="text-sm text-gray-700 leading-relaxed">
											{instruction}
										</p>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
				</div>
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
