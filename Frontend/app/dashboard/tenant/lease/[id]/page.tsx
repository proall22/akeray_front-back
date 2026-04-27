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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { Wrench } from "lucide-react";

type Lease = {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: string;
	status: string;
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
		rentAmount: number;
		totalUnits: number;
		deposit: number;
		status: "occupied" | "vacant";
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
		status: "occupied" | "vacant";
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

function formatCurrency(value: number): string {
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
		`Notice period of ${
			leaseData?.noticePeriod ?? "30"
		} days required for lease termination`,
		"Late payment fee of 500 ETB after 5 days grace period",
		"Tenant responsible for utilities (electricity, water, internet)",
		"No pets allowed without written permission",
		"Property maintenance requests to be submitted through the system",
		"Lease automatically renewable for another year with mutual agreement",
	];

	useEffect(() => {
		async function fetchLeaseAndTenant() {
			setLoading(true);
			setError(null);

			try {
				const leaseRes = await api.get<Lease[]>("/tenant/leases");
				if (!leaseRes.data || leaseRes.data.length === 0) {
					setError("No lease found for this tenant.");
					setLeaseData(null);
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const lease = leaseRes.data[0];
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

		fetchLeaseAndTenant();
	}, []);

	const daysUntilExpiry =
		leaseData && leaseData.endDate
			? Math.ceil(
					(new Date(leaseData.endDate).getTime() - Date.now()) /
						(1000 * 60 * 60 * 24)
			  )
			: null;

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Wrench className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading lease data...</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-3 p-3">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Lease Agreement Details
							</h1>
							<p className="text-sm text-gray-600">
								Comprehensive lease information for{" "}
								{leaseData?.tenant?.firstname} {leaseData?.tenant?.lastname}
							</p>
							<p className="text-xs text-gray-500">
								Lease ID: {leaseData?.id} • Property:{" "}
								{leaseData?.property?.name} (ID: {leaseData?.property?.id}) •
								Unit:{" "}
								{leaseData?.property?.totalUnits === 0
									? "Standalone"
									: leaseData?.unit?.unitNumber ?? "N/A"}
								{leaseData?.property?.totalUnits === 0
									? ""
									: ` (ID: ${leaseData?.unit?.id ?? "N/A"})`}
							</p>
						</div>
						<div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:space-x-2 w-full sm:w-auto">
							<Button
								variant="outline"
								asChild
								className="h-10 border-gray-200 hover:bg-gray-50 text-xs w-full sm:w-auto"
							>
								<Link href="/dashboard/tenant/lease">
									<ArrowLeft className="h-4 w-4 mr-1" />
									Back to Leases
								</Link>
							</Button>
							<Button
								asChild
								className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white text-xs w-full sm:w-auto"
							>
								<Link href={`/dashboard/tenant/lease/renewal`}>
									<FileText className="h-4 w-4 mr-1" />
									Request Renewal
								</Link>
							</Button>
							<Button
								asChild
								className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white text-xs w-full sm:w-auto"
							>
								<Link href={`/dashboard/tenant/lease/renewal`}>
									<Edit className="h-4 w-4 mr-1" />
									Edit Lease
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{/* Error State */}
				{error && (
					<Card className="border border-red-200 bg-red-50 p-3 text-center">
						<p className="text-sm font-semibold text-red-700">{error}</p>
						<p className="text-xs text-red-600">
							Please contact support or your property manager for assistance.
						</p>
					</Card>
				)}

				{/* Main Content */}
				{!error && leaseData && (
					<div className="space-y-3">
						{/* Lease Overview */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<FileText className="h-5 w-5 text-emerald-600" />
									<span>Lease Overview</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Key lease details
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Lease Period
											</p>
											<p className="text-sm font-semibold text-gray-900">
												{formatDate(leaseData.startDate)} -{" "}
												{formatDate(leaseData.endDate)}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Monthly Rent
											</p>
											<p className="text-sm font-semibold text-emerald-600 truncate max-w-[140px]">
												{formatCurrency(
													parseFloat(leaseData.rentAmount || "0")
												)}
											</p>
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
													<p className="text-xs text-gray-600">
														Due on {day}
														{daySuffix} of each month
													</p>
												);
											})()}
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Security Deposit
											</p>
											<p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
												{formatCurrency(
													leaseData?.unit?.deposit ??
														leaseData?.property.deposit ??
														0
												)}
											</p>
											<p className="text-xs text-gray-600">2 months rent</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Status
											</p>
											<Badge
												className={`${
													leaseData?.unit?.status === "occupied"
														? "bg-green-100 text-green-800"
														: "bg-gray-100 text-gray-800"
												} font-medium text-xs`}
											>
												{leaseData?.unit?.status ??
													leaseData?.property?.status ??
													"N/A"}
											</Badge>
											<p className="text-xs text-gray-600">
												{daysUntilExpiry} days remaining
											</p>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Tenant and Property Information */}
						<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
							{/* Tenant Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<User className="h-5 w-5 text-blue-600" />
										<span>Tenant Information</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Tenant details and contact information
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
										<div className="flex items-center space-x-3">
											<Avatar className="h-12 w-12 ring-2 ring-blue-200">
												<AvatarImage
													src={leaseData.tenant.profileImage}
													alt={`${leaseData.tenant.firstname} ${leaseData.tenant.lastname}`.trim()}
												/>
												<AvatarFallback className="bg-blue-500 text-white text-sm font-medium">
													{leaseData.tenant.firstname
														? leaseData.tenant.firstname[0].toUpperCase()
														: "U"}
													{leaseData.tenant.lastname
														? leaseData.tenant.lastname[0].toUpperCase()
														: ""}
												</AvatarFallback>
											</Avatar>
											<div>
												<p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
													{leaseData.tenant.firstname}{" "}
													{leaseData.tenant.lastname}
												</p>
												<p className="text-xs text-gray-600">
													{leaseData.tenant.occupation}
												</p>
												<p className="text-xs text-blue-600">
													Tenant since {formatDate(leaseData.startDate)}
												</p>
											</div>
										</div>
									</div>
									<div className="space-y-2">
										<div className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-50 transition-colors">
											<Phone className="h-4 w-4 text-emerald-600" />
											<div>
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{leaseData.tenant.phone}
												</p>
												<p className="text-xs text-gray-600">Primary Phone</p>
											</div>
										</div>
										<div className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-50 transition-colors">
											<Mail className="h-4 w-4 text-blue-600" />
											<div>
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{leaseData.tenant.email}
												</p>
												<p className="text-xs text-gray-600">Email Address</p>
											</div>
										</div>
										<div className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-50 transition-colors">
											<Phone className="h-4 w-4 text-red-600" />
											<div>
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{leaseData.tenant.emergencyContact}
												</p>
												<p className="text-xs text-gray-600">
													Emergency Contact
												</p>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Property Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Building className="h-5 w-5 text-purple-600" />
										<span>Property Information</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Details about the leased property
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
										<h3 className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
											{leaseData.property.name}
										</h3>
										<p className="text-xs text-gray-600">
											Property ID: {leaseData.property.id}
										</p>
										{leaseData.unit?.unitNumber && (
											<p className="text-xs text-purple-600 mt-1">
												Unit: {leaseData.unit.unitNumber} (ID:{" "}
												{leaseData.unit.id})
											</p>
										)}
										<p className="text-xs text-gray-600 mt-1 truncate max-w-[140px]">
											{leaseData.property.address}
										</p>
									</div>
									<div className="grid grid-cols-2 gap-3">
										<div className="text-center p-2 bg-emerald-50 rounded-lg border border-emerald-200">
											<p className="text-sm font-semibold text-emerald-600">
												{leaseData.unit?.bedrooms ??
													leaseData.property.bedrooms ??
													"N/A"}
											</p>
											<p className="text-xs text-gray-600">Bedrooms</p>
										</div>
										<div className="text-center p-2 bg-blue-50 rounded-lg border border-blue-200">
											<p className="text-sm font-semibold text-blue-600">
												{leaseData.unit?.bathrooms ??
													leaseData.property.bathrooms ??
													"N/A"}
											</p>
											<p className="text-xs text-gray-600">Bathrooms</p>
										</div>
									</div>
									<div className="text-center p-2 bg-gray-50 rounded-lg border border-gray-200">
										<p className="text-sm font-semibold text-gray-600">
											{leaseData.property.squareMeters ?? "N/A"} m²
										</p>
										<p className="text-xs text-gray-600">Total Area</p>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Lease Terms & Documents */}
						<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
							{/* Lease Terms */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<FileText className="h-5 w-5 text-orange-600" />
										<span>Lease Terms & Conditions</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Key terms and conditions of this lease
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-2">
									{leaseTerms.map((term, index) => (
										<div
											key={index}
											className="flex items-start space-x-2 p-2 bg-orange-50 rounded-md border border-orange-200"
										>
											<div className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
												<span className="text-xs font-medium text-orange-600">
													{index + 1}
												</span>
											</div>
											<p className="text-xs text-gray-700 leading-relaxed truncate max-w-[calc(100%-2rem)]">
												{term}
											</p>
										</div>
									))}
								</CardContent>
							</Card>

							{/* Documents */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<FileText className="h-5 w-5 text-purple-600" />
										<span>Lease Documents</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										All documents related to this lease
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-2">
									{leaseData.documents?.length ? (
										leaseData.documents.map((doc, index) => (
											<div
												key={index}
												className="flex items-center justify-between p-2 rounded-md hover:bg-gray-50 transition-colors border border-gray-200"
											>
												<div className="flex items-center space-x-2">
													<FileText className="h-4 w-4 text-purple-600" />
													<div>
														<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
															{doc.name}
														</p>
														<p className="text-xs text-gray-600">
															{doc.type} • {doc.size} • {formatDate(doc.date)}
														</p>
													</div>
												</div>
												<Button
													variant="ghost"
													size="sm"
													className="text-purple-600 hover:text-purple-700"
													aria-label={`Download ${doc.name}`}
												>
													<Download className="h-4 w-4" />
												</Button>
											</div>
										))
									) : (
										<p className="text-xs text-gray-600">
											No documents available.
										</p>
									)}
								</CardContent>
							</Card>
						</div>

						{/* Important Dates */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<Calendar className="h-5 w-5 text-red-600" />
									<span>Important Dates & Deadlines</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Key dates and deadlines for this lease
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="grid grid-cols-1 md:grid-cols-3 gap-3">
									<div className="text-center p-2 bg-emerald-50 rounded-lg border border-emerald-200">
										<Calendar className="h-6 w-6 text-emerald-600 mx-auto mb-2" />
										<h3 className="text-xs font-medium text-gray-900">
											Lease Start
										</h3>
										<p className="text-sm font-semibold text-emerald-600">
											{formatDate(leaseData.startDate)}
										</p>
										<p className="text-xs text-gray-600">Agreement began</p>
									</div>
									<div className="text-center p-2 bg-yellow-50 rounded-lg border border-yellow-200">
										<Calendar className="h-6 w-6 text-yellow-600 mx-auto mb-2" />
										<h3 className="text-xs font-medium text-gray-900">
											Lease End
										</h3>
										<p className="text-sm font-semibold text-yellow-600">
											{formatDate(leaseData.endDate)}
										</p>
										<p className="text-xs text-gray-600">
											{daysUntilExpiry} days remaining
										</p>
									</div>
									<div className="text-center p-2 bg-purple-50 rounded-lg border border-purple-200">
										<FileText className="h-6 w-6 text-purple-600 mx-auto mb-2" />
										<h3 className="text-xs font-medium text-gray-900">
											Notice Period
										</h3>
										<p className="text-sm font-semibold text-purple-600">
											{leaseData.noticePeriod ?? "30"} days
										</p>
										<p className="text-xs text-gray-600">
											Required for termination
										</p>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				)}
			</div>
		</DashboardLayout>
	);
}
