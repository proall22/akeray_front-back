"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Download,
	Calendar,
	User,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
	invoiceType: "rental" | "sale";
	invoiceDate: string;
	createdAt: string;
	property: { name: string; address?: string };
	unit?: { unitNumber: string };
	amount: number;
	vatAmount: number;
	totalAmount: number;
	date: string;
	dueDate: string;
	status: "generated" | "sent" | "paid" | "overdue";
	month: string;
	tenant: {
		firstname: string;
		lastname: string;
		phone: string;
		email: string;
		profileImage?: string;
	};
	ownerId: number;
	owner: { firstname: string; lastname: string };
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}
function getStatusColor(status: string) {
	switch (status) {
		case "generated":
			return "bg-blue-100 text-blue-800";
		case "sent":
			return "bg-yellow-100 text-yellow-800";
		case "paid":
			return "bg-emerald-100 text-emerald-800";
		case "overdue":
			return "bg-red-100 text-red-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

export default function OwnerInvoiceDetailsPage() {
	const params = useParams();
	const invoiceId = params.id as string;

	const [invoiceData, setInvoiceData] = useState<Invoice | null>(null);
	const [ownerName, setOwnerName] = useState<{
		firstname: string;
		lastname: string;
	} | null>(null);
	const [businessSetup, setBusinessSetup] = useState<BusinessSetup | null>(
		null
	);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchInvoiceAndBusiness = async () => {
			try {
				setLoading(true);
				const [invoiceRes, businessRes] = await Promise.all([
					api.get<Invoice>(`/owner/invoices/${invoiceId}`),
					api.get<BusinessSetup>("/owner/business-setup"),
				]);

				setInvoiceData(invoiceRes.data);
				setBusinessSetup(businessRes.data);

				if (invoiceRes.data.ownerId) {
					const ownerRes = await api.get<{
						firstname: string;
						lastname: string;
					}>(`/owners/${invoiceRes.data.ownerId}`);
					setOwnerName(ownerRes.data);
				}
			} catch (err: any) {
				console.error("Failed to fetch invoice/business setup/owner:", err);
				setError(err.message || "Failed to fetch invoice details");
			} finally {
				setLoading(false);
			}
		};

		fetchInvoiceAndBusiness();
	}, [invoiceId]);

	const createInvoicePayload = () => {
		if (!invoiceData || !businessSetup) return null;

		return createInvoiceFromData({
			invoiceNumber: invoiceData.invoiceNumber,
			invoiceType: invoiceData.invoiceType,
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
				name: ownerName
					? `${ownerName.firstname} ${ownerName.lastname}`
					: "Owner Name",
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

	const paymentInstructions = businessSetup
		? [
				"Payment can be made via Bank Transfer or Mobile Money",
				`Bank Transfer: ${businessSetup.bankName} - Account: ${businessSetup.bankAccount}`,
				`Mobile Money: CBE Birr, M-Birr to ${businessSetup.businessPhone}`,
				`Reference: ${invoiceData?.invoiceNumber || "N/A"} when making payment`,
				`Late payment fee of ${businessSetup.lateFeeAmount} ETB applies after due date`,
		  ]
		: [];

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading invoice details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !invoiceData || !businessSetup) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">
						{error || "Failed to load invoice details"}
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<Button
						variant="outline"
						asChild
						className="border-emerald-300 hover:bg-emerald-50 text-sm mb-4"
					>
						<Link href="/dashboard/owner/invoices">
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Invoices
						</Link>
					</Button>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Invoice Details
							</h1>
							<p className="text-sm text-gray-600">
								Complete invoice information and payment details
							</p>
							<p className="text-xs text-gray-500">
								Invoice ID: {invoiceData.id} •{" "}
								{invoiceData.month || "Purchase Invoice"}
							</p>
						</div>
						<div className="flex space-x-2">
							<Button
								variant="outline"
								onClick={handleDownloadPDF}
								className="border-emerald-300 hover:bg-emerald-50 text-sm"
							>
								<Download className="h-4 w-4 mr-2" />
								Download PDF
							</Button>
							<Button
								variant="outline"
								onClick={handlePrintInvoice}
								className="border-blue-300 hover:bg-blue-50 text-sm"
							>
								Print Invoice
							</Button>
						</div>
					</div>
				</div>

				{/* Invoice Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base">
							<Receipt className="h-5 w-5 text-emerald-600" />
							<span>Invoice Overview</span>
						</CardTitle>
						<CardDescription>Summary of the invoice</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Invoice Number
								</p>
								<p className="text-sm font-semibold text-gray-900 truncate max-w-[150px]">
									{invoiceData.invoiceNumber}
								</p>
								<Badge className="bg-blue-100 text-blue-800 text-sm">
									{invoiceData.invoiceType === "rental" ? "Rental" : "Purchase"}
								</Badge>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Total Amount
								</p>
								<p className="text-base font-semibold text-gray-900 truncate max-w-[150px]">
									{formatCurrency(invoiceData.totalAmount)}
								</p>
								<p className="text-xs text-gray-500">
									VAT: {formatCurrency(invoiceData.vatAmount)}
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Invoice Date
								</p>
								<p className="text-sm font-semibold text-gray-900">
									{new Date(invoiceData.createdAt).toLocaleDateString()}
								</p>
								<p className="text-xs text-gray-500">
									Due: {new Date(invoiceData.dueDate).toLocaleDateString()}
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">Status</p>
								<Badge
									className={`${getStatusColor(invoiceData.status)} text-sm`}
								>
									{invoiceData.status}
								</Badge>
							</div>
						</div>
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
					{/* Invoice Details */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<FileText className="h-5 w-5 text-blue-600" />
								<span>Invoice Details</span>
							</CardTitle>
							<CardDescription>
								Detailed breakdown of charges and fees
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-4">
								<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
									<h3 className="text-base font-semibold text-gray-900 mb-1">
										{invoiceData.property.name}
									</h3>
									{invoiceData.unit && (
										<p className="text-sm text-blue-600 font-medium">
											Unit {invoiceData.unit.unitNumber}
										</p>
									)}
									{invoiceData.month && (
										<p className="text-sm text-gray-500 mt-1">
											Billing Period: {invoiceData.month}
										</p>
									)}
								</div>
								<div className="space-y-2">
									<h4 className="text-sm font-semibold text-gray-900">
										Invoice Breakdown
									</h4>
									<div className="space-y-2">
										<div className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
											<span className="text-sm font-medium text-gray-700">
												{invoiceData.invoiceType === "rental"
													? "Monthly Rent"
													: "Property Purchase"}
												:
											</span>
											<span className="text-sm font-semibold truncate max-w-[150px]">
												{formatCurrency(invoiceData.amount)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-blue-50">
											<span className="text-sm font-medium text-blue-700">
												VAT (15%):
											</span>
											<span className="text-sm font-semibold text-blue-600 truncate max-w-[150px]">
												{formatCurrency(invoiceData.vatAmount)}
											</span>
										</div>
										<Separator />
										<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
											<span className="text-sm font-semibold text-gray-900">
												Total Amount:
											</span>
											<span className="text-base font-semibold text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(invoiceData.totalAmount)}
											</span>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Customer Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<User className="h-5 w-5 text-purple-600" />
								<span>Customer Information</span>
							</CardTitle>
							<CardDescription>
								Details about the invoice recipient
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-4">
								<div className="p-2 rounded-lg bg-purple-50 border border-purple-100 flex items-center space-x-3">
									<Avatar className="h-10 w-10 ring-2 ring-purple-200">
										<AvatarImage
											src={
												invoiceData.tenant?.profileImage
													? invoiceData.tenant.profileImage.startsWith("http")
														? invoiceData.tenant.profileImage
														: `http://localhost:5000${invoiceData.tenant.profileImage}`
													: undefined
											}
											alt={`${invoiceData.tenant?.firstname ?? "User"} ${
												invoiceData.tenant?.lastname ?? ""
											}`}
										/>
										<AvatarFallback className="bg-purple-100 text-purple-600">
											{(invoiceData.tenant?.firstname?.[0] ?? "") +
												(invoiceData.tenant?.lastname?.[0] ?? "")}
										</AvatarFallback>
									</Avatar>
									<div>
										<h3 className="text-base font-semibold text-gray-900">
											{`${invoiceData.tenant.firstname} ${invoiceData.tenant.lastname}`}
										</h3>
										<p className="text-sm text-purple-600 font-medium">
											{invoiceData.invoiceType === "rental"
												? "Tenant"
												: "Buyer"}
										</p>
									</div>
								</div>
								<div className="space-y-2">
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
											<Phone className="h-4 w-4 text-emerald-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{invoiceData.tenant.phone}
											</p>
											<p className="text-xs text-gray-500">Phone</p>
										</div>
									</div>
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
											<Mail className="h-4 w-4 text-blue-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{invoiceData.tenant.email}
											</p>
											<p className="text-xs text-gray-500">Email</p>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Payment Instructions */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base">
							<DollarSign className="h-5 w-5 text-emerald-600" />
							<span>Payment Instructions</span>
						</CardTitle>
						<CardDescription>
							How the customer can make payment for this invoice
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<div className="space-y-2">
							{paymentInstructions.map((instruction, index) => (
								<div
									key={index}
									className="flex items-start space-x-2 p-2 rounded-lg bg-emerald-50 border border-emerald-100"
								>
									<div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
										<span className="text-xs font-semibold text-emerald-600">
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
		</DashboardLayout>
	);
}
