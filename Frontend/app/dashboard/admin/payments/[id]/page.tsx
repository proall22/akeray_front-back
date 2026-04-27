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
	rejectionReason: string;
	lease?: Lease;
	notes: string;
	receiptNumber: string;
	paidDate: string | null;
	status: "paid" | "pending" | "overdue" | "partial" | string;
	paymentMethod: string | null;
	referenceNumber: string;
	lateFee: number;
	avatar?: string;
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

export default function PaymentDetailsPage() {
	const params = useParams();
	const paymentId = params?.id as string;
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [paymentData, setPaymentData] = useState<Payment | null>(null);

	useEffect(() => {
		if (!paymentId) return;

		const fetchPayment = async () => {
			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment>(
					`/admin/payments/${paymentId}`,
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
				return "bg-green-100 text-green-800";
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
	const StatusIcon = getStatusIcon(paymentData?.status || "");

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<Button
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-50 mb-4"
						>
							<Link href="/dashboard/admin/payments">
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
						{paymentData && (
							<p className="text-xs text-gray-500">
								Payment ID: {paymentData.id}
							</p>
						)}
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							className="border-gray-300 hover:bg-gray-50"
						>
							<Download className="h-4 w-4 mr-2" />
							Download Receipt
						</Button>
						<Button
							variant="outline"
							className="border-gray-300 hover:bg-gray-50"
						>
							<Receipt className="h-4 w-4 mr-2" />
							Print Receipt
						</Button>
					</div>
				</div>

				{/* Payment Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold flex items-center space-x-2">
							<CheckCircle className="h-5 w-5 text-green-600" />
							<span>Payment Overview</span>
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4">
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-600">
									Total Payment Amount
								</p>
								<p className="text-lg font-semibold text-gray-900">
									{paymentData?.amount.toLocaleString()} ETB
								</p>
								<p className="text-xs text-gray-500">
									For{" "}
									{paymentData?.lease?.startDate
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
								<p className="text-sm font-medium text-gray-600">
									Payment Date
								</p>
								<p className="text-sm font-semibold text-gray-900">
									{paymentData?.paidDate
										? new Date(paymentData.paidDate).toLocaleDateString()
										: "N/A"}
								</p>
								<p className="text-xs text-gray-500">Paid on time</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-600">
									Payment Method
								</p>
								<p className="text-sm font-semibold text-gray-900">
									{getMethodLabel(paymentData?.paymentMethod || null)}
								</p>
								<p className="text-xs text-gray-500 flex items-center gap-1">
									Reference Number:
									<span className="bg-yellow-50 text-yellow-700 text-xs font-semibold px-2 py-0.5 rounded-full border border-yellow-100 max-w-[120px] truncate">
										{paymentData?.referenceNumber}
									</span>
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-600">Status</p>
								<span
									className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium ${getStatusColor(
										paymentData?.status || ""
									)}`}
								>
									{StatusIcon && <StatusIcon className="w-4 h-4" />}
									{paymentData?.status}
								</span>
								<p className="text-xs text-gray-500">
									Receipt: {paymentData?.receiptNumber}
								</p>
							</div>
						</div>
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
					{/* Tenant Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="text-base font-semibold flex items-center space-x-2">
								<User className="h-5 w-5 text-blue-600" />
								<span>Tenant Information</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Details about the tenant who made this payment
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-4">
								<div className="flex items-center space-x-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
									<Avatar className="h-12 w-12 border">
										<AvatarImage src={paymentData?.tenant.profileImage} />
										<AvatarFallback className="bg-blue-100 text-blue-800 font-semibold text-sm">
											{(paymentData?.tenant?.firstname ?? "U")
												.split(" ")
												.map((n) => n[0])
												.join("")}
										</AvatarFallback>
									</Avatar>
									<div>
										<p className="font-semibold text-sm text-gray-900">
											{paymentData?.tenant.firstname}{" "}
											{paymentData?.tenant.lastname}
										</p>
										<p className="text-xs text-blue-600">
											Occupation: {paymentData?.tenant.occupation}
										</p>
									</div>
								</div>
								<div className="space-y-2">
									<div className="flex items-center space-x-2 p-2 bg-gray-50 border border-gray-100 rounded">
										<div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
											<span className="text-emerald-600 text-xs">📞</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{paymentData?.tenant.phone}
											</p>
											<p className="text-xs text-gray-500">Phone Number</p>
										</div>
									</div>
									<div className="flex items-center space-x-2 p-2 bg-gray-50 border border-gray-100 rounded">
										<div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
											<span className="text-blue-600 text-xs">✉️</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{paymentData?.tenant.email}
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
								<CardTitle className="text-base font-semibold flex items-center space-x-2">
									<Building className="h-5 w-5 text-purple-600" />
									<span>Property Information</span>
								</CardTitle>
								<CardDescription className="text-sm text-gray-600">
									Details about the property for this payment
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4">
								<div className="p-3 bg-purple-50 border border-purple-100 rounded-lg">
									<h3 className="font-semibold text-sm text-gray-900">
										{paymentData?.lease?.property?.name}{" "}
										<span className="ml-2 inline-block px-2 py-0.5 text-xs text-gray-600 bg-gray-100 border border-gray-200 rounded-full">
											Property ID: {paymentData?.lease?.property?.id}
										</span>
									</h3>
									<p className="text-purple-700 font-medium text-sm mt-1">
										Unit: {paymentData?.lease?.unit?.unitNumber}{" "}
										<span className="ml-2 inline-block px-2 py-0.5 text-xs text-purple-600 bg-purple-100 border border-purple-200 rounded-full">
											Unit ID: {paymentData?.lease?.unit?.id}
										</span>
									</p>
									<p className="text-xs text-gray-600 mt-1">
										{paymentData?.lease?.property?.address}
									</p>
								</div>
							</CardContent>
						</Card>

						{/* Payment Breakdown */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-semibold flex items-center space-x-2">
									<DollarSign className="h-5 w-5 text-green-600" />
									<span>Payment Breakdown</span>
								</CardTitle>
								<CardDescription className="text-sm text-gray-600">
									Detailed payment calculation
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4">
								<div className="space-y-2">
									<div className="flex justify-between items-center p-2 bg-gray-50 border border-gray-100 rounded">
										<span className="text-sm font-medium text-gray-700">
											Base Rent:
										</span>
										<span className="font-semibold text-gray-900">
											{paymentData?.lease?.rentAmount} ETB
										</span>
									</div>
									<div className="flex justify-between items-center p-2 bg-gray-50 border border-gray-100 rounded">
										<span className="text-sm font-medium text-gray-700">
											Deposit Amount:
										</span>
										<span className="font-semibold text-gray-900">
											{paymentData?.lease?.unit?.deposit} ETB
										</span>
									</div>
									{(paymentData?.lateFee ?? 0) > 0 && (
										<div className="flex justify-between items-center p-2 bg-red-50 border border-red-100 rounded">
											<span className="text-sm font-medium text-red-700">
												Late Fee:
											</span>
											<span className="font-semibold text-red-600">
												+{paymentData?.lateFee?.toLocaleString()} ETB
											</span>
										</div>
									)}
									{(paymentData?.breakdown?.discount ?? 0) > 0 && (
										<div className="flex justify-between items-center p-2 bg-green-50 border border-green-100 rounded">
											<span className="text-sm font-medium text-green-700">
												Discount:
											</span>
											<span className="font-semibold text-green-600">
												-{paymentData?.breakdown?.discount?.toLocaleString()}{" "}
												ETB
											</span>
										</div>
									)}
									<Separator />
									<div className="flex justify-between items-center p-3 bg-gray-100 border border-gray-200 rounded">
										<span className="text-base font-bold text-gray-900">
											Total Amount:
										</span>
										<span className="text-lg font-bold text-green-600">
											{paymentData?.amount.toLocaleString()} ETB
										</span>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Payment Rejection */}
				{paymentData?.status === "rejected" && paymentData?.rejectionReason && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="text-base font-semibold flex items-center space-x-2">
								<Receipt className="h-5 w-5 text-orange-600" />
								<span>Rejection Reason Notes</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Additional information about this payment purchase request
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="p-3 bg-orange-50 border border-orange-100 rounded-lg">
								<p className="text-sm text-gray-700 leading-relaxed">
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
