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
	if (!value || value === 0) return "0 ETB";
	if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B ETB`;
	if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M ETB`;
	if (value >= 1e3) return `${(value / 1e3).toFixed(0)}K ETB`;
	return `${value.toLocaleString()} ETB`;
}

export default function PaymentDetailsPage() {
	const params = useParams();
	const paymentId = params?.id as string;
	const [paymentData, setPaymentData] = useState<Payment | null>(null);
	const [loading, setLoading] = useState(false);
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
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-lg text-gray-600 font-medium animate-pulse">
						Loading payment details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !paymentData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<CreditCard className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">Error</h3>
					<p className="text-gray-600">
						{error || "No payment data available."}
					</p>
				</div>
			</DashboardLayout>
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
							<Link href="/dashboard/owner/payments">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Payments
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Payment Details
							</h1>
							<p className="text-lg text-gray-600">
								Complete payment information and receipt
							</p>
							<p className="text-sm text-gray-500">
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
						<div className="flex space-x-3">
							<Button
								variant="outline"
								className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
							>
								<Download className="h-4 w-4 mr-2" />
								Download Receipt
							</Button>
							<Button
								variant="outline"
								className="border-blue-300 hover:bg-blue-50 bg-transparent"
							>
								<Receipt className="h-4 w-4 mr-2" />
								Print Receipt
							</Button>
						</div>
					</div>
				</div>

				{/* Payment Overview */}
				<div
					className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								{StatusIcon && (
									<StatusIcon className="h-6 w-6 text-emerald-600" />
								)}
								<span>Payment Overview</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Payment Amount
									</p>
									<p className="text-3xl font-bold text-emerald-600 truncate max-w-[150px]">
										{formatCurrency(paymentData.amount)}
									</p>
									<p className="text-sm text-gray-600">
										For{" "}
										{paymentData.lease?.startDate
											? new Date(
													paymentData.lease.startDate
											  ).toLocaleDateString("en-US", {
													month: "long",
													year: "numeric",
											  })
											: "N/A"}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Payment Date
									</p>
									<p className="text-lg font-semibold text-gray-900">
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
									<p className="text-lg font-semibold text-gray-900">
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
										className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-lg ${getStatusColor(
											paymentData.status
										)}`}
									>
										{StatusIcon && <StatusIcon className="w-5 h-5" />}
										{paymentData.status || "N/A"}
									</span>
									<p className="text-sm text-gray-600">
										Receipt: {paymentData.receiptNumber}
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Tenant Information */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<User className="h-6 w-6 text-blue-600" />
									<span>Tenant Information</span>
								</CardTitle>
								<CardDescription>
									Details about the tenant who made this payment
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-6">
									<div className="flex items-center space-x-4 p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100">
										<Avatar className="h-16 w-16 ring-4 ring-blue-200">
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
											<AvatarFallback className="bg-gradient-to-br from-blue-500 to-emerald-500 text-white font-bold text-lg">
												{(paymentData.tenant?.firstname ?? "U")
													.split(" ")
													.map((n) => n[0])
													.join("")
													.toUpperCase()}
											</AvatarFallback>
										</Avatar>
										<div className="flex-1">
											<p className="font-semibold text-lg text-gray-900">
												{paymentData.tenant.firstname}{" "}
												{paymentData.tenant.lastname}
											</p>
											<p className="text-sm text-blue-600 font-medium">
												Occupation: {paymentData.tenant.occupation}
											</p>
										</div>
									</div>
									<div className="space-y-3">
										<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
											<div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
												<span className="text-emerald-600 font-bold">📞</span>
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900">
													{paymentData.tenant.phone}
												</p>
												<p className="text-xs text-gray-500">Phone Number</p>
											</div>
										</div>
										<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
											<div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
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
					</div>

					{/* Property & Payment Breakdown */}
					<div className="space-y-8">
						{/* Property Information */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-800"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="flex items-center space-x-3 text-xl">
										<Building className="h-6 w-6 text-purple-600" />
										<span>Property Information</span>
									</CardTitle>
									<CardDescription>
										Details about the property for this payment
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
										<h3 className="font-semibold text-lg text-gray-900 mb-2">
											{paymentData.lease?.property?.name || "N/A"}{" "}
											<span className="ml-2 inline-block px-3 py-1 text-xs text-gray-600 bg-gray-300 border border-gray-200 rounded-full shadow-sm">
												Property ID: {paymentData.lease?.property?.id || "N/A"}
											</span>
										</h3>
										<p className="text-purple-600 font-medium text-lg">
											Unit: {paymentData.lease?.unit?.unitNumber || "N/A"}{" "}
											<span className="ml-2 inline-block px-3 py-1 text-xs text-purple-600 bg-purple-100 border border-purple-200 rounded-full shadow-sm">
												Unit ID: {paymentData.lease?.unit?.id || "N/A"}
											</span>
										</p>
										<p className="text-sm text-gray-600 mt-2">
											{paymentData.lease?.property?.address || "N/A"}
										</p>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Payment Breakdown */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1000"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="flex items-center space-x-3 text-xl">
										<DollarSign className="h-6 w-6 text-emerald-600" />
										<span>Payment Breakdown</span>
									</CardTitle>
									<CardDescription>
										Detailed payment calculation
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<div className="flex justify-between items-center p-3 rounded-xl bg-gray-50">
											<span className="text-sm font-medium text-gray-700">
												Base Rent:
											</span>
											<span className="font-semibold">
												{paymentData?.lease?.rentAmount} ETB
											</span>
										</div>
										<div className="flex justify-between items-center p-3 rounded-xl bg-gray-50">
											<span className="text-sm font-medium text-gray-700">
												Deposit Amount:
											</span>
											<span className="font-semibold">
												{paymentData?.lease?.unit?.deposit}ETB
											</span>
										</div>

										{(paymentData?.lateFee ?? 0) > 0 && (
											<div className="flex justify-between items-center p-3 rounded-xl bg-red-50">
												<span className="text-sm font-medium text-red-700">
													Late Fee:
												</span>
												<span className="font-semibold text-red-600">
													+{paymentData?.lateFee?.toLocaleString()} ETB
												</span>
											</div>
										)}

										{(paymentData?.breakdown?.discount ?? 0) > 0 && (
											<div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50">
												<span className="text-sm font-medium text-emerald-700">
													Discount:
												</span>
												<span className="font-semibold text-emerald-600">
													-{paymentData?.breakdown?.discount?.toLocaleString()}{" "}
													ETB
												</span>
											</div>
										)}

										<Separator />

										<div className="flex justify-between items-center p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-200">
											<span className="text-lg font-bold text-gray-900">
												Total Amount:
											</span>
											<span className="text-2xl font-bold text-emerald-600">
												{paymentData?.amount.toLocaleString()} ETB
											</span>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>
				</div>

				{/* Payment Notes */}
				{paymentData.notes && (
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<Receipt className="h-6 w-6 text-orange-600" />
									<span>Payment Notes</span>
								</CardTitle>
								<CardDescription>
									Additional information about this payment
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
									<p className="text-gray-700 leading-relaxed">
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
					</div>
				)}

				{/* Payment Rejection */}
				{paymentData.status === "rejected" && paymentData.rejectionReason && (
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<Receipt className="h-6 w-6 text-orange-600" />
									<span>Rejection Reason Notes</span>
								</CardTitle>
								<CardDescription>
									Additional information about this payment purchase Request
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
									<p className="text-gray-700 leading-relaxed">
										{paymentData.rejectionReason}
									</p>
								</div>
							</CardContent>
						</Card>
					</div>
				)}
			</div>
		</DashboardLayout>
	);
}
