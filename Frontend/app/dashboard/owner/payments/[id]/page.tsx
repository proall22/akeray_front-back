"use client";

import { useState, useEffect } from "react";
import {
	CreditCard,
	Download,
	Calendar,
	User,
	Building,
	DollarSign,
	ArrowLeft,
	Receipt,
	CheckCircle,
	AlertCircle,
	Clock,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";
import { useParams } from "next/navigation";

interface Payment {
	id: string;
	tenant: {
		id: string;
		profileImage?: string;
		firstname?: string;
		lastname?: string;
		email: string;
		phone: string;
		occupation: string;
	};
	tenantId: number;
	amount: number;
	endDate: string;
	lease?: Lease;
	notes: string;
	receiptNumber: string;
	rejectionReason: string;
	paidDate: string | null;
	status: "paid" | "pending" | "overdue" | "partial" | string;
	paymentMethod: string | null;
	referenceNumber: string;
	lateFee: number;
	breakdown?: {
		discount: number;
		otherFees?: number;
		[key: string]: number | undefined;
	};
}

interface Lease {
	id: number;
	tenant: {
		id: string;
		avatar?: string;
		firstname?: string;
		lastname?: string;
	};
	property: { id: number; name: string; address: string };
	unit: { id: number; unitNumber: string; deposit: number };
	propertyId: number;
	unitId: number;
	startDate: string;
	endDate: string;
	rentAmount: number;
	monthlyRent?: number;
}

function formatCurrency(value: number | undefined): string {
	return value ? value.toLocaleString() + " ETB" : "0 ETB";
}

export default function PaymentDetailsPage() {
	const params = useParams();
	const paymentId = params?.id as string;
	const [paymentData, setPaymentData] = useState<Payment | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!paymentId) return;

		const fetchPayment = async () => {
			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment>(
					`/owner/payments/${paymentId}`,
					{
						headers: { Authorization: `Bearer ${token}` },
					}
				);

				setPaymentData(response.data);
				setError(null);
			} catch (err) {
				setError("Failed to fetch payment details.");
				console.error(err);
				setPaymentData(null);
			} finally {
				setLoading(false);
			}
		};

		fetchPayment();
	}, [paymentId]);

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			case "partial":
				return "bg-orange-100 text-orange-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "paid":
				return CheckCircle;
			case "pending":
				return Clock;
			case "overdue":
				return AlertCircle;
			default:
				return Clock;
		}
	};

	const getMethodLabel = (method: string | null) => {
		if (!method) return "N/A";
		switch (method) {
			case "bank_transfer":
				return "Bank Transfer";
			case "cash":
				return "Cash";
			case "mobile_money":
				return "Mobile Money";
			default:
				return method;
		}
	};

	const StatusIcon = paymentData?.status
		? getStatusIcon(paymentData.status)
		: null;

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<CreditCard className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading payment details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !paymentData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<CreditCard className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">
						{error || "No payment data available."}
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 text-sm mb-2"
						>
							<Link href="/dashboard/owner/payments">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Payments
							</Link>
						</Button>
						<h1 className="text-lg font-semibold text-gray-900">
							Payment Details
						</h1>
						<p className="text-sm text-gray-600">
							Complete payment information and receipt
						</p>
						<p className="text-xs text-gray-500">
							Payment ID: {paymentData.id} •{" "}
							{paymentData.lease?.startDate
								? new Date(paymentData.lease.startDate).toLocaleDateString(
										"en-US",
										{
											month: "long",
											year: "numeric",
										}
								  )
								: "N/A"}
						</p>
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
						>
							<Download className="h-4 w-4 mr-2" />
							Download Receipt
						</Button>
						<Button
							variant="outline"
							className="border-blue-300 hover:bg-blue-50 text-sm"
						>
							<Receipt className="h-4 w-4 mr-2" />
							Print Receipt
						</Button>
					</div>
				</div>

				{/* Payment Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base">
							{StatusIcon && (
								<StatusIcon className="h-5 w-5 text-emerald-600" />
							)}
							Payment Overview
						</CardTitle>
					</CardHeader>
					<CardContent className="p-3">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Payment Amount
								</p>
								<p className="text-lg font-semibold text-emerald-600">
									{formatCurrency(paymentData.amount)}
								</p>
								<p className="text-sm text-gray-600">
									For{" "}
									{paymentData.lease?.startDate
										? new Date(paymentData.lease.startDate).toLocaleDateString(
												"en-US",
												{
													month: "long",
													year: "numeric",
												}
										  )
										: "N/A"}
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Payment Date
								</p>
								<p className="text-base font-semibold text-gray-900">
									{paymentData.paidDate
										? new Date(paymentData.paidDate).toLocaleDateString()
										: "Not paid"}
								</p>
								<p className="text-sm text-gray-600">
									{paymentData.paidDate ? "Paid on time" : "Pending payment"}
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Payment Method
								</p>
								<p className="text-base font-semibold text-gray-900">
									{getMethodLabel(paymentData.paymentMethod)}
								</p>
								<p className="text-sm text-gray-600 flex items-center gap-1">
									Reference Number:{" "}
									<span className="bg-yellow-50 text-yellow-700 text-xs font-semibold px-2 py-0.5 rounded-full border border-yellow-100 max-w-[120px] truncate">
										{paymentData.referenceNumber}
									</span>
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">Status</p>
								<span
									className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold text-sm ${getStatusColor(
										paymentData.status
									)}`}
								>
									{StatusIcon && <StatusIcon className="w-4 h-4" />}
									{paymentData.status || "N/A"}
								</span>
								<p className="text-sm text-gray-600">
									Receipt: {paymentData.receiptNumber}
								</p>
							</div>
						</div>
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
					{/* Tenant Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<User className="h-5 w-5 text-blue-600" />
								Tenant Information
							</CardTitle>
							<CardDescription>
								Details about the tenant who made this payment
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-4">
								<div className="flex items-center space-x-3 p-2 rounded-lg bg-blue-50 border border-blue-100">
									<Avatar className="h-12 w-12 ring-2 ring-blue-200">
										<AvatarImage
											src={
												paymentData.tenant?.profileImage
													? paymentData.tenant.profileImage.startsWith("http")
														? paymentData.tenant.profileImage
														: `http://localhost:5000${paymentData.tenant.profileImage}`
													: undefined
											}
											alt={`${
												paymentData.tenant?.firstname ?? "User"
											}'s avatar`}
										/>
										<AvatarFallback className="bg-blue-100 text-blue-800 font-semibold text-base">
											{(paymentData.tenant?.firstname ?? "U")
												.split(" ")
												.map((n) => n[0])
												.join("")
												.toUpperCase()}
										</AvatarFallback>
									</Avatar>
									<div>
										<p className="font-semibold text-base text-gray-900">
											{paymentData.tenant.firstname}{" "}
											{paymentData.tenant.lastname}
										</p>
										<p className="text-sm text-blue-600 font-medium">
											Occupation: {paymentData.tenant.occupation}
										</p>
									</div>
								</div>
								<div className="space-y-2">
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
											<span className="text-emerald-600 font-bold">📞</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{paymentData.tenant.phone}
											</p>
											<p className="text-xs text-gray-500">Phone Number</p>
										</div>
									</div>
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
											<span className="text-blue-600 font-bold">✉️</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{paymentData.tenant.email}
											</p>
											<p className="text-xs text-gray-500">Email Address</p>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Property & Payment Breakdown */}
					<div className="space-y-4">
						{/* Property Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base">
									<Building className="h-5 w-5 text-purple-600" />
									Property Information
								</CardTitle>
								<CardDescription>
									Details about the property for this payment
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="p-2 rounded-lg bg-purple-50 border border-purple-100">
									<h3 className="font-semibold text-base text-gray-900 mb-1">
										{paymentData.lease?.property?.name || "N/A"}{" "}
										<span className="ml-1 inline-block px-2 py-0.5 text-xs text-gray-600 bg-gray-200 border border-gray-300 rounded-full">
											Property ID: {paymentData.lease?.property?.id || "N/A"}
										</span>
									</h3>
									<p className="text-purple-600 font-medium text-sm">
										Unit: {paymentData.lease?.unit?.unitNumber || "N/A"}{" "}
										<span className="ml-1 inline-block px-2 py-0.5 text-xs text-purple-600 bg-purple-100 border border-purple-200 rounded-full">
											Unit ID: {paymentData.lease?.unit?.id || "N/A"}
										</span>
									</p>
									<p className="text-sm text-gray-600 mt-1">
										{paymentData.lease?.property?.address || "N/A"}
									</p>
								</div>
							</CardContent>
						</Card>

						{/* Payment Breakdown */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base">
									<DollarSign className="h-5 w-5 text-emerald-600" />
									Payment Breakdown
								</CardTitle>
								<CardDescription>Detailed payment calculation</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-2">
									<div className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
										<span className="text-sm font-medium text-gray-700">
											Base Rent:
										</span>
										<span className="font-semibold">
											{formatCurrency(paymentData?.lease?.rentAmount)}
										</span>
									</div>
									<div className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
										<span className="text-sm font-medium text-gray-700">
											Deposit Amount:
										</span>
										<span className="font-semibold">
											{formatCurrency(paymentData?.lease?.unit?.deposit)}
										</span>
									</div>

									{(paymentData?.lateFee ?? 0) > 0 && (
										<div className="flex justify-between items-center p-2 rounded-lg bg-red-50">
											<span className="text-sm font-medium text-red-700">
												Late Fee:
											</span>
											<span className="font-semibold text-red-600">
												+{formatCurrency(paymentData?.lateFee)}
											</span>
										</div>
									)}

									{(paymentData?.breakdown?.discount ?? 0) > 0 && (
										<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50">
											<span className="text-sm font-medium text-emerald-700">
												Discount:
											</span>
											<span className="font-semibold text-emerald-600">
												-{formatCurrency(paymentData?.breakdown?.discount)}
											</span>
										</div>
									)}

									<Separator />

									<div className="flex justify-between items-center p-3 rounded-lg bg-emerald-50 border border-emerald-200">
										<span className="text-base font-bold text-gray-900">
											Total Amount:
										</span>
										<span className="text-lg font-bold text-emerald-600">
											{formatCurrency(paymentData?.amount)}
										</span>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Payment Notes */}
				{paymentData.notes && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Receipt className="h-5 w-5 text-orange-600" />
								Payment Notes
							</CardTitle>
							<CardDescription>
								Additional information about this payment
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="p-2 rounded-lg bg-orange-50 border border-orange-200">
								<p className="text-gray-700 text-sm leading-relaxed">
									{paymentData.status === "rejected"
										? "This payment was rejected. See rejection reason below."
										: paymentData.status === "pending"
										? "This payment is currently pending. Please follow up with the tenant if necessary."
										: paymentData.status === "paid"
										? "This payment has been paid."
										: ""}
								</p>
							</div>
						</CardContent>
					</Card>
				)}

				{/* Payment Rejection */}
				{paymentData.status === "rejected" && paymentData.rejectionReason && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Receipt className="h-5 w-5 text-orange-600" />
								Rejection Reason Notes
							</CardTitle>
							<CardDescription>
								Additional information about this payment purchase Request
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="p-2 rounded-lg bg-orange-50 border border-orange-200">
								<p className="text-gray-700 text-sm leading-relaxed">
									{paymentData.rejectionReason}
								</p>
							</div>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
