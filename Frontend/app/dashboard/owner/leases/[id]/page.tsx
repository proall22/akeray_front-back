"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Download,
	Calendar,
	User,
	Building,
	DollarSign,
	ArrowLeft,
	Edit,
	Phone,
	Mail,
	CheckCircle,
	Clock,
	AlertCircle,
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";

type Lease = {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: string;
	status: string;
	payment: Payment[];
	noticePeriod: string;
	tenant: {
		firstname: string;
		lastname: string;
		profileImage: string;
		email: string;
		phone: string;
		occupation: string;
		emergencyContact: string;
	};
	property: {
		id: number;
		name: string;
		address: string;
		squareMeters: number;
		monthlyRent: number;
		deposit: number;
		status: "occupied" | "vaccunt";
		bedrooms: number;
		bathrooms: number;
		unit: {
			id: number;
			unitNumber: string;
			monthlyRent: number;
			deposit: number;
			bedrooms: number;
			bathrooms: number;
		};
		city: string;
		images: string[];
		ownerId?: number;
	};
	unit: {
		id: number;
		unitNumber: string;
		monthlyRent: number;
		bedrooms: number;
		bathrooms: number;
		deposit: number;
		status: "occupied" | "vaccunt";
	};
	documents?: {
		id: string;
		name: string;
		type: string;
		size: string;
		date: string;
		url?: string;
	}[];
};

type Owner = {
	id: number;
	firstname: string;
	lastname: string;
	email: string;
	phone: string;
};

interface Unit {
	id: string;
	unitNumber: string;
	monthlyRent: number;
	deposit: number;
}

interface Payment {
	id: string;
	month: string;
	amount: number;
	leaseId: string;
	referenceNumber: string;
	paidDate: string | null;
	endDate: string | null;
	status: "paid" | "due" | "overdue" | "partial";
	paymentMethod: string | null;
	property: string;
	unit: Unit[];
	notes: string;
}

function formatCurrency(value: number): string {
	if (value === 0) return "0 ETB";
	if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B ETB`;
	if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M ETB`;
	if (value >= 1e3) return `${(value / 1e3).toFixed(0)}K ETB`;
	return `${value.toLocaleString()} ETB`;
}

function formatDate(dateString?: string) {
	if (!dateString) return "N/A";
	const date = new Date(dateString);
	const day = String(date.getDate()).padStart(2, "0");
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const year = date.getFullYear();
	return `${day}-${month}-${year}`;
}

export default function LeaseDetailsPage() {
	const [payments, setPayments] = useState<Payment[]>([]);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const params = useParams();

	const leaseTerms = [
		"Monthly rent payment due on the 1st of each month",
		`Security deposit of ${formatCurrency(
			leaseData?.unit?.deposit ?? leaseData?.property?.deposit ?? 0
		)} (equivalent to 2 months rent)`,
		"30-day notice required for lease termination",
		"Late payment fee of 500 ETB after 5 days grace period",
		"Tenant responsible for utilities (electricity, water, internet)",
		"No pets allowed without written permission",
		"Property maintenance requests to be submitted through the system",
		"Lease automatically renewable for another year with mutual agreement",
	];

	useEffect(() => {
		async function fetchLeaseAndOwner() {
			setLoading(true);
			setError(null);

			try {
				const leaseRes = await api.get<Lease[]>(`/owner/leases`);
				if (!leaseRes.data || leaseRes.data.length === 0) {
					setError("No lease found for this tenant.");
					setLeaseData(null);
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const lease = leaseRes.data.find((l) => l.id === params.id);
				if (!lease) {
					setError("Lease not found.");
					setLeaseData(null);
					setOwnerData(null);
					setLoading(false);
					return;
				}

				setLeaseData(lease);
				const ownerId = lease.property.ownerId;

				if (!ownerId) {
					setError("Owner ID not found in lease data.");
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
				setOwnerData(ownerRes.data);
				setError(null);
			} catch (err: unknown) {
				let message = "Failed to fetch data.";
				if (err instanceof Error) message = err.message;
				setError(message);
				setLeaseData(null);
				setOwnerData(null);
			} finally {
				setLoading(false);
			}
		}

		fetchLeaseAndOwner();
	}, [params.id]);

	useEffect(() => {
		const fetchPayments = async () => {
			if (!leaseData?.id) return;

			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment[]>(
					`/owner/payments/lease/${leaseData.id}`,
					{
						headers: { Authorization: `Bearer ${token}` },
					}
				);

				setPayments(response.data || []);
				setError(null);
			} catch (err: any) {
				setError("Failed to fetch payments.");
				console.error(err);
				setPayments([]);
			} finally {
				setLoading(false);
			}
		};

		fetchPayments();
	}, [leaseData?.id]);

	const daysUntilExpiry =
		leaseData && leaseData.endDate
			? Math.ceil(
					(new Date(leaseData.endDate).getTime() - Date.now()) /
						(1000 * 60 * 60 * 24)
			  )
			: null;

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

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-lg text-gray-600 font-medium animate-pulse">
						Loading lease details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !leaseData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<FileText className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">Error</h3>
					<p className="text-gray-600">{error || "No lease data available."}</p>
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
							<Link href="/dashboard/owner/leases">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Leases
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Lease Agreement Details
							</h1>
							<p className="text-lg text-gray-600">
								Comprehensive lease information for {leaseData.tenant.firstname}{" "}
								{leaseData.tenant.lastname}
							</p>
							<p className="text-sm text-gray-500">
								Lease ID: {leaseData.id} • {leaseData.property.name} - Unit{" "}
								{leaseData.unit.unitNumber}
							</p>
						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
							>
								<Download className="h-4 w-4 mr-2" />
								Download PDF
							</Button>
							<Button
								asChild
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
							>
								<Link href={`/dashboard/owner/leases/${params.id}/edit`}>
									<Edit className="h-4 w-4 mr-2" />
									Edit Lease
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{/* Lease Overview */}
				<div
					className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<FileText className="h-6 w-6 text-emerald-600" />
								<span>Lease Overview</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Lease Period
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{formatDate(leaseData?.startDate)} -{" "}
										{formatDate(leaseData?.endDate)}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Monthly Rent
									</p>
									<p className="text-lg font-bold text-emerald-600 truncate max-w-[150px]">
										{formatCurrency(
											leaseData.unit?.monthlyRent ??
												leaseData.property?.monthlyRent ??
												0
										)}
									</p>
									{leaseData && leaseData.endDate && (
										<>
											{(() => {
												const endDateObj = new Date(leaseData.endDate);
												const day = endDateObj.getDate();
												const getOrdinal = (n: number) => {
													if (n % 10 === 1 && n % 100 !== 11) return "st";
													if (n % 10 === 2 && n % 100 !== 12) return "nd";
													if (n % 10 === 3 && n % 100 !== 13) return "rd";
													return "th";
												};
												const daySuffix = getOrdinal(day);
												return (
													<>
														<p className="text-sm text-gray-600">
															Due on {day}
															{daySuffix} of each month
														</p>
														<p className="text-sm text-gray-600">
															Lease expires in {daysUntilExpiry} day
															{daysUntilExpiry === 1 ? "" : "s"}
														</p>
													</>
												);
											})()}
										</>
									)}
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Security Deposit
									</p>
									<p className="text-lg font-semibold text-gray-900 truncate max-w-[150px]">
										{formatCurrency(
											leaseData.unit?.deposit ??
												leaseData.property?.deposit ??
												0
										)}
									</p>
									<p className="text-sm text-gray-600">2 months rent</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">Status</p>
									<Badge className="bg-emerald-100 text-emerald-800 font-semibold">
										{leaseData.unit?.status ??
											leaseData.property?.status ??
											"N/A"}
									</Badge>
									<p className="text-sm text-gray-600">
										{daysUntilExpiry} days remaining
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
									Complete tenant details and contact information
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-6">
									<div className="flex items-center space-x-4 p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100">
										<Avatar className="h-16 w-16 ring-4 ring-blue-200">
											<AvatarImage src={leaseData.tenant.profileImage} />
											<AvatarFallback className="bg-gradient-to-br from-blue-500 to-emerald-500 text-white font-bold text-lg">
												{leaseData.tenant.firstname
													.split(" ")
													.map((n) => n[0])
													.join("")}
											</AvatarFallback>
										</Avatar>
										<div className="flex-1">
											<p className="font-semibold text-lg text-gray-900">
												{leaseData.tenant.firstname} {leaseData.tenant.lastname}
											</p>
											<p className="text-sm text-gray-600">
												Occupation - {leaseData.tenant.occupation}
											</p>
											<p className="text-sm text-blue-600 font-medium">
												Tenant since{" "}
												{leaseData.endDate
													? formatDate(leaseData.endDate)
													: "N/A"}
											</p>
										</div>
									</div>
									<div className="space-y-4">
										<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
											<div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
												<Phone className="h-5 w-5 text-emerald-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900">
													{leaseData.tenant.phone}
												</p>
												<p className="text-xs text-gray-500">Primary Phone</p>
											</div>
										</div>
										<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
											<div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
												<Mail className="h-5 w-5 text-blue-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900">
													{leaseData.tenant.email}
												</p>
												<p className="text-xs text-gray-500">Email Address</p>
											</div>
										</div>
										<div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
											<div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
												<Phone className="h-5 w-5 text-red-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900">
													{leaseData.tenant.emergencyContact}
												</p>
												<p className="text-xs text-gray-500">
													Emergency Contact
												</p>
											</div>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>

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
									Details about the leased property
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-6">
									<div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
										<h3 className="font-semibold text-lg text-gray-900 mb-2">
											{leaseData.property.name}
										</h3>
										<p className="text-purple-600 font-medium">
											Unit {leaseData.unit.unitNumber}
										</p>
										<p className="text-sm text-gray-600 mt-1">
											{leaseData.property.address}
										</p>
									</div>
									<div className="grid grid-cols-2 gap-4">
										<div className="text-center p-4 rounded-xl bg-emerald-50 border border-emerald-200">
											<p className="text-2xl font-bold text-emerald-600">
												{leaseData.unit?.bedrooms ??
													leaseData.property?.bedrooms ??
													"N/A"}
											</p>
											<p className="text-sm text-emerald-700">Bedrooms</p>
										</div>
										<div className="text-center p-4 rounded-xl bg-blue-50 border border-blue-200">
											<p className="text-2xl font-bold text-blue-600">
												{leaseData.unit?.bathrooms ??
													leaseData.property?.bathrooms ??
													"N/A"}
											</p>
											<p className="text-sm text-blue-700">Bathrooms</p>
										</div>
									</div>
									<div className="text-center p-4 rounded-xl bg-gray-50 border border-gray-200">
										<p className="text-2xl font-bold text-gray-600">
											{leaseData.property?.squareMeters ?? "N/A"} m²
										</p>
										<p className="text-sm text-gray-700">Total Area</p>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Payment History */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1000"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<DollarSign className="h-6 w-6 text-emerald-600" />
								<span>Payment History</span>
							</CardTitle>
							<CardDescription>
								Complete payment record for this lease
							</CardDescription>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Payment ID</TableHead>
										<TableHead>Property & Unit</TableHead>
										<TableHead>Payment Month</TableHead>
										<TableHead>Total Amount</TableHead>
										<TableHead>Payment Paid Date</TableHead>
										<TableHead>Payment Method</TableHead>
										<TableHead>Payment Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{Array.isArray(payments) && payments.length > 0 ? (
										payments.map((payment, index) => {
											const StatusIcon = getStatusIcon(payment.status);
											return (
												<TableRow key={index} className="hover:bg-gray-50">
													<TableCell>
														<span className="font-mono text-sm font-medium">
															PAY-{payment.id}
														</span>
													</TableCell>
													<TableCell>
														<div className="text-sm space-y-1">
															<p>
																<span className="font-semibold text-gray-700">
																	Property:
																</span>{" "}
																<span className="text-gray-900 font-medium">
																	{leaseData?.property?.name ?? "N/A"}
																</span>
															</p>
															<p>
																<span className="font-semibold text-gray-700">
																	Unit:
																</span>{" "}
																<span className="text-sm text-gray-500">
																	{leaseData?.unit?.unitNumber ?? "Standalone"}
																</span>
															</p>
														</div>
													</TableCell>
													<TableCell>
														<span className="font-medium">
															{leaseData?.startDate
																? new Date(leaseData.startDate).toLocaleString(
																		"en-US",
																		{
																			month: "long",
																			year: "numeric",
																		}
																  )
																: "N/A"}
														</span>
													</TableCell>
													<TableCell>
														<span className="font-semibold text-emerald-600 truncate max-w-[150px]">
															{formatCurrency(payment.amount)}
														</span>
													</TableCell>
													<TableCell>
														<span className="text-sm">
															{payment.paidDate
																? new Date(
																		payment.paidDate
																  ).toLocaleDateString()
																: "N/A"}
														</span>
													</TableCell>
													<TableCell>
														<span className="text-sm">
															{getMethodLabel(payment.paymentMethod)}
														</span>
													</TableCell>
													<TableCell>
														<Badge className={getStatusColor(payment.status)}>
															<StatusIcon className="w-4 h-4 mr-1" />
															{payment.status}
														</Badge>
													</TableCell>
												</TableRow>
											);
										})
									) : (
										<TableRow>
											<TableCell
												colSpan={7}
												className="text-center text-sm text-gray-500"
											>
												No payments found.
											</TableCell>
										</TableRow>
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</div>

				{/* Lease Terms & Documents */}
				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Lease Terms */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<FileText className="h-6 w-6 text-orange-600" />
									<span>Lease Terms & Conditions</span>
								</CardTitle>
								<CardDescription>
									Key terms and conditions of this lease
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{leaseTerms.map((term, index) => (
										<div
											key={index}
											className="flex items-start space-x-3 p-3 rounded-xl bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-100"
										>
											<div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 mt-0.5">
												<span className="text-xs font-bold text-orange-600">
													{index + 1}
												</span>
											</div>
											<p className="text-sm text-gray-700 leading-relaxed">
												{term}
											</p>
										</div>
									))}
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Documents */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1400"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<FileText className="h-6 w-6 text-purple-600" />
									<span>Lease Documents</span>
								</CardTitle>
								<CardDescription>
									All documents related to this lease
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{leaseData.documents?.map((doc, index) => (
										<div
											key={index}
											className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
										>
											<div className="flex items-center space-x-3">
												<div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
													<FileText className="h-5 w-5 text-purple-600" />
												</div>
												<div>
													<p className="font-medium text-gray-900">
														{doc.name}
													</p>
													<p className="text-xs text-gray-500">
														{doc.type} • {doc.size} •{" "}
														{new Date(doc.date).toLocaleDateString()}
													</p>
												</div>
											</div>
											<Button
												variant="ghost"
												size="sm"
												className="text-purple-600 hover:text-purple-700"
											>
												<Download className="h-4 w-4" />
											</Button>
										</div>
									))}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Important Dates */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1600"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<Calendar className="h-6 w-6 text-red-600" />
								<span>Important Dates & Deadlines</span>
							</CardTitle>
							<CardDescription>
								Key dates and deadlines for this lease
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
								<div className="text-center p-6 rounded-2xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-100">
									<div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
										<Calendar className="h-8 w-8 text-emerald-600" />
									</div>
									<h3 className="font-semibold text-gray-900 mb-2">
										Lease Start
									</h3>
									<p className="text-lg font-bold text-emerald-600">
										{formatDate(leaseData.startDate)}
									</p>
									<p className="text-sm text-gray-500">Agreement began</p>
								</div>
								<div className="text-center p-6 rounded-2xl bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-100">
									<div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-4">
										<Calendar className="h-8 w-8 text-yellow-600" />
									</div>
									<h3 className="font-semibold text-gray-900 mb-2">
										Lease End
									</h3>
									<p className="text-lg font-bold text-yellow-600">
										{formatDate(leaseData.endDate)}
									</p>
									<p className="text-sm text-gray-500">
										{daysUntilExpiry} days remaining
									</p>
								</div>
								<div className="text-center p-6 rounded-2xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
									<div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-4">
										<FileText className="h-8 w-8 text-purple-600" />
									</div>
									<h3 className="font-semibold text-gray-900 mb-2">
										Notice Period
									</h3>
									<p className="text-lg font-bold text-purple-600">
										{leaseData?.endDate
											? Math.max(
													0,
													Math.ceil(
														(new Date(leaseData.endDate).getTime() -
															Date.now()) /
															(1000 * 60 * 60 * 24)
													) - 10
											  )
											: "N/A"}{" "}
										days
									</p>
									<p className="text-sm text-gray-500">
										Required for termination
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</DashboardLayout>
	);
}
