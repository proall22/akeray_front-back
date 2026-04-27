"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Download,
	Home,
	MapPin,
	User,
	Calendar,
	Clock,
	Eye,
	Wrench,
	Phone,
	Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	CardDescription,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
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
import { jsPDF } from "jspdf";
import { ChevronLeft, ChevronRight } from "lucide-react";
import api from "@/lib/api";

const leaseTerms = [
	"Monthly rent payment due on the 1st of each month",
	"Security deposit required before move-in",
	"30-day written notice required for lease termination",
	"Late payment fee applies after grace period",
	"Tenant responsible for utilities (electricity, water, internet)",
	"No pets allowed without written permission",
	"Maintenance requests must be submitted through the system",
	"Lease automatically renewable with mutual agreement",
	"No subletting or unauthorized occupants allowed",
	"Property must be returned in original condition (normal wear and tear excepted)",
];

type Lease = {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: string;
	status: string;
	noticePeriod: string;
	tenant: {
		id: number;
		firstname: string;
		lastname: string;
		email: string;
		phone: string;
		avatar: string;
		profileImage: string;
	};
	property: {
		id: number;
		name: string;
		address: string;
		city: string;
		images: string[];
		ownerId?: number;
		totalUnits: number;
		monthlyRent: number;
		deposit: number;
	};
	unit: {
		id: number;
		unitNumber: string;
		monthlyRent: number;
		deposit: number;
	};
};

type Owner = {
	id: number;
	firstname: string;
	lastname: string;
	email: string;
	phone: string;
	profileImage: string;
};

type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

function getStatusColor(status: LeaseStatus): string {
	switch (status) {
		case "active":
			return "bg-green-100 text-green-800";
		case "pending":
			return "bg-yellow-100 text-yellow-800";
		case "expired":
			return "bg-red-100 text-red-800";
		case "terminated":
			return "bg-gray-100 text-gray-800";
		case "expiring":
			return "bg-orange-100 text-orange-800";
		default:
			return "bg-gray-100 text-gray-600";
	}
}

const getStatusLabel = (status: string) => {
	switch (status) {
		case "active":
			return "Active";
		case "expiring":
			return "Expiring Soon";
		case "expired":
			return "Expired";
		case "terminated":
			return "Terminated";
		default:
			return status;
	}
};

export default function TenantLeasePage() {
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [tenantLeases, setTenantLeases] = useState<Lease[]>([]);
	const [selectedLeaseId, setSelectedLeaseId] = useState<string | undefined>(
		undefined
	);
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		async function fetchLeaseAndOwner() {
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
				setTenantLeases(leaseRes.data);
				setSelectedLeaseId(lease.id);

				const ownerId = lease.property.ownerId;

				if (!ownerId) {
					setError("Owner ID not found in lease data.");
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
				setOwnerData(ownerRes.data);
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
	}, []);

	const selectedLease =
		tenantLeases.find((lease) => lease.id === selectedLeaseId) ||
		tenantLeases[0];

	const daysUntilExpiry =
		selectedLease && selectedLease.endDate
			? Math.ceil(
					(new Date(selectedLease.endDate).getTime() - Date.now()) /
						(1000 * 60 * 60 * 24)
			  )
			: null;

	const generateLeasePDF = async (
		lease: (typeof tenantLeases)[0],
		doc: jsPDF,
		yOffset: number,
		ownerData?: {
			firstname?: string;
			phone?: string;
			email?: string;
		}
	) => {
		const logoUrl = "https://via.placeholder.com/150x50.png?text=Koket+Logo";
		const pageWidth = doc.internal.pageSize.getWidth();
		const logoWidth = 50;
		const logoHeight = 15;

		// Add logo
		try {
			doc.addImage(
				logoUrl,
				"PNG",
				(pageWidth - logoWidth) / 2,
				yOffset,
				logoWidth,
				logoHeight
			);
			yOffset += logoHeight + 10;
		} catch (error) {
			console.error("Error adding logo:", error);
		}

		// Title
		doc.setFontSize(20);
		doc.setFont("helvetica", "bold");
		doc.text("Koket Investment", pageWidth / 2, yOffset, { align: "center" });
		yOffset += 12;

		// Lease title
		doc.setFontSize(16);
		doc.setFont("helvetica", "normal");
		doc.text(`Lease Agreement: ${lease.id}`, 20, yOffset);
		yOffset += 10;

		// Lease details
		doc.setFontSize(12);
		doc.text(`Property: ${lease.property?.name ?? "N/A"}`, 20, yOffset);
		yOffset += 8;
		doc.text(`Address: ${lease.property?.address ?? "N/A"}`, 20, yOffset);
		yOffset += 8;
		if (lease.unit) {
			doc.text(`Unit: ${lease.unit.unitNumber}`, 20, yOffset);
			yOffset += 8;
		}
		doc.text(
			`Tenant: ${lease.tenant.firstname} ${lease.tenant.lastname}`,
			20,
			yOffset
		);
		yOffset += 8;
		doc.text(`Landlord: ${ownerData?.firstname ?? "N/A"}`, 20, yOffset);
		yOffset += 8;
		doc.text(
			`Lease Period: ${new Date(
				lease.startDate
			).toLocaleDateString()} to ${new Date(
				lease.endDate
			).toLocaleDateString()}`,
			20,
			yOffset
		);
		yOffset += 8;

		// Handle rent and deposit
		const monthlyRent =
			lease.unit?.monthlyRent ?? lease.property?.monthlyRent ?? 0;
		const deposit = lease.unit?.deposit ?? lease.property?.deposit ?? 0;
		doc.text(`Monthly Rent: ${formatCurrency(monthlyRent)}`, 20, yOffset);
		yOffset += 8;
		doc.text(`Deposit: ${formatCurrency(deposit)}`, 20, yOffset);
		yOffset += 8;
		doc.text(`Status: ${lease.status}`, 20, yOffset);
		yOffset += 8;
		doc.text(`Notice Period: ${lease.noticePeriod} days`, 20, yOffset);
		yOffset += 10;

		// Lease Terms
		doc.setFontSize(14);
		doc.text("Lease Terms & Conditions", 20, yOffset);
		yOffset += 8;
		doc.setFontSize(12);

		leaseTerms.forEach((term, index) => {
			if (yOffset > 250) {
				doc.addPage();
				yOffset = 20;
			}
			doc.text(`${index + 1}. ${term}`, 20, yOffset, {
				maxWidth: pageWidth - 40,
			});
			yOffset +=
				8 *
					Math.ceil(
						doc.getTextWidth(`${index + 1}. ${term}`) / (pageWidth - 40)
					) +
				2;
		});

		// Landlord Information
		yOffset += 10;
		if (yOffset > 250) {
			doc.addPage();
			yOffset = 20;
		}
		doc.setFontSize(14);
		doc.text("Landlord Information", 20, yOffset);
		yOffset += 8;
		doc.setFontSize(12);
		doc.text(`Name: ${ownerData?.firstname ?? "N/A"}`, 20, yOffset);
		yOffset += 8;
		doc.text(`Phone: ${ownerData?.phone ?? "N/A"}`, 20, yOffset);
		yOffset += 8;
		doc.text(`Email: ${ownerData?.email ?? "N/A"}`, 20, yOffset);
		yOffset += 8;
		doc.text("Emergency Contact: +251-911-654321 (24/7)", 20, yOffset);
		yOffset += 10;

		// Important Dates
		doc.setFontSize(14);
		doc.text("Important Dates", 20, yOffset);
		yOffset += 8;
		doc.setFontSize(12);
		doc.text(
			`Lease Start: ${new Date(lease.startDate).toLocaleDateString()}`,
			20,
			yOffset
		);
		yOffset += 8;
		doc.text(
			`Lease End: ${new Date(lease.endDate).toLocaleDateString()}`,
			20,
			yOffset
		);
		yOffset += 8;
		doc.text(`Notice Period: ${lease.noticePeriod} days`, 20, yOffset);

		return yOffset;
	};

	const handleDownloadPDF = async () => {
		if (!selectedLease) return;
		const doc = new jsPDF();
		await generateLeasePDF(selectedLease, doc, 20, ownerData);
		doc.save(`lease-${selectedLease.id}.pdf`);
	};

	const handleDownloadAllPDFs = async () => {
		const doc = new jsPDF();
		let yOffset = 20;

		for (const lease of tenantLeases) {
			yOffset = await generateLeasePDF(lease, doc, yOffset, ownerData);
			if (lease !== tenantLeases[tenantLeases.length - 1]) {
				doc.addPage();
				yOffset = 20;
			}
		}
		doc.save("all-leases.pdf");
	};

	const handleNavigateLease = (direction: "prev" | "next") => {
		const currentIndex = tenantLeases.findIndex(
			(lease) => lease.id === selectedLeaseId
		);
		let newIndex;
		if (direction === "prev") {
			newIndex = currentIndex > 0 ? currentIndex - 1 : tenantLeases.length - 1;
		} else {
			newIndex = currentIndex < tenantLeases.length - 1 ? currentIndex + 1 : 0;
		}
		setSelectedLeaseId(tenantLeases[newIndex].id);
	};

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
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								My Lease Agreement
							</h1>
							<p className="text-sm text-gray-600">
								View and manage your lease agreements
							</p>
							<p className="text-xs text-gray-500">
								Select a lease to view details or download documents
							</p>
						</div>
						<div className="flex flex-col sm:flex-row gap-2">
							<Button
								variant="outline"
								onClick={handleDownloadAllPDFs}
								className="border-gray-200 hover:bg-gray-50 text-xs"
							>
								<Download className="h-4 w-4 mr-1" />
								All PDFs
							</Button>
							<Button
								onClick={handleDownloadPDF}
								className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
								disabled={!selectedLease}
							>
								<Download className="h-4 w-4 mr-1" />
								Current PDF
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
					<>
						{/* Lease Selection */}
						<div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
							<div className="flex-1">
								<Select
									value={selectedLeaseId}
									onValueChange={setSelectedLeaseId}
								>
									<SelectTrigger className="border-gray-200 focus:border-emerald-500 text-sm h-10">
										<SelectValue placeholder="Select a lease" />
									</SelectTrigger>
									<SelectContent className="max-h-96 overflow-y-auto">
										{tenantLeases.map((lease) => (
											<SelectItem key={lease.id} value={lease.id}>
												{lease.property.name}
												{lease.unit
													? ` - ${lease.unit.unitNumber}`
													: " (Entire Property)"}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="flex items-center gap-2">
								<Button
									variant="outline"
									size="icon"
									onClick={() => handleNavigateLease("prev")}
									className="border-gray-200 hover:bg-gray-50"
									aria-label="Previous lease"
								>
									<ChevronLeft className="h-4 w-4" />
								</Button>
								<Button
									variant="outline"
									size="icon"
									onClick={() => handleNavigateLease("next")}
									className="border-gray-200 hover:bg-gray-50"
									aria-label="Next lease"
								>
									<ChevronRight className="h-4 w-4" />
								</Button>
							</div>
						</div>

						<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
							{/* Lease Overview */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Home className="h-5 w-5 text-emerald-600" />
										<span>Lease Overview</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Summary of your lease agreement
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-1">
												<p className="text-xs font-medium text-gray-700">
													Property
												</p>
												<p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
													{selectedLease?.property?.name ?? "N/A"}
												</p>
												<p className="text-xs text-gray-600 flex items-center">
													<MapPin className="h-4 w-4 mr-1" />
													{selectedLease?.property?.totalUnits === 0
														? "Standalone Home"
														: selectedLease?.unit?.unitNumber ?? "N/A"}
												</p>
											</div>
											<div className="space-y-1">
												<p className="text-xs font-medium text-gray-700">
													Lease Period
												</p>
												<p className="text-sm font-semibold text-gray-900">
													{new Date(selectedLease.startDate).toLocaleDateString(
														"en-US",
														{
															month: "long",
															day: "numeric",
															year: "numeric",
														}
													)}
												</p>
												<p className="text-xs text-gray-600">
													to{" "}
													{new Date(selectedLease.endDate).toLocaleDateString(
														"en-US",
														{
															month: "long",
															day: "numeric",
															year: "numeric",
														}
													)}
												</p>
											</div>
											<div className="space-y-1">
												<p className="text-xs font-medium text-gray-700">
													Monthly Rent
												</p>
												<p className="text-sm font-semibold text-emerald-600 truncate max-w-[140px]">
													{selectedLease?.property?.totalUnits === 0
														? formatCurrency(
																selectedLease?.property?.monthlyRent ?? 0
														  )
														: formatCurrency(
																selectedLease?.unit?.monthlyRent ?? 0
														  )}
												</p>
												<p className="text-xs text-gray-600">
													Deposit:{" "}
													{selectedLease?.property?.totalUnits === 0
														? formatCurrency(
																selectedLease?.property?.deposit ?? 0
														  )
														: formatCurrency(selectedLease?.unit?.deposit ?? 0)}
												</p>
											</div>
											<div className="space-y-1">
												<p className="text-xs font-medium text-gray-700">
													Status
												</p>
												<Badge
													className={getStatusColor(
														(selectedLease?.status ?? "active") as LeaseStatus
													)}
												>
													{getStatusLabel(selectedLease?.status ?? "active")}
												</Badge>
												<p className="text-xs text-gray-600">
													{daysUntilExpiry !== null
														? `${daysUntilExpiry} day${
																daysUntilExpiry !== 1 ? "s" : ""
														  } remaining`
														: "N/A"}
												</p>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Landlord Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<User className="h-5 w-5 text-purple-600" />
										<span>Landlord Information</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Contact details for your property owner
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									{ownerData ? (
										<div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
											<div className="flex items-center space-x-3 mb-2">
												<Avatar className="h-12 w-12 ring-2 ring-purple-200">
													<AvatarImage
														src={
															ownerData.profileImage
																? ownerData.profileImage.startsWith("http")
																	? ownerData.profileImage
																	: `http://localhost:5000${ownerData.profileImage}`
																: undefined
														}
														alt={`${ownerData.firstname ?? ""} ${
															ownerData.lastname ?? ""
														}`}
													/>
													<AvatarFallback className="bg-purple-200 text-purple-800 font-medium text-sm">
														{ownerData.firstname?.charAt(0) ?? "N"}
														{ownerData.lastname?.charAt(0) ?? "A"}
													</AvatarFallback>
												</Avatar>
												<div>
													<p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
														{ownerData.firstname} {ownerData.lastname}
													</p>
													<p className="text-xs text-purple-600 font-medium">
														Akeray Properties
													</p>
												</div>
											</div>
											<div className="space-y-2">
												<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-shadow duration-200">
													<Phone className="h-4 w-4 text-emerald-600" />
													<div>
														<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
															{ownerData.phone ?? "N/A"}
														</p>
														<p className="text-xs text-gray-600">Phone</p>
													</div>
												</div>
												<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-shadow duration-200">
													<Mail className="h-4 w-4 text-blue-600" />
													<div>
														<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
															{ownerData.email ?? "N/A"}
														</p>
														<p className="text-xs text-gray-600">Email</p>
													</div>
												</div>
												<Separator />
												<div className="flex items-center space-x-2 p-2 rounded-lg bg-red-50 border border-red-200">
													<Phone className="h-4 w-4 text-red-600" />
													<div>
														<p className="text-xs font-medium text-gray-900">
															+251-911-654321
														</p>
														<p className="text-xs text-gray-600">
															24/7 Emergency Line
														</p>
													</div>
												</div>
											</div>
										</div>
									) : (
										<p className="text-xs text-gray-600 italic">
											Loading landlord info...
										</p>
									)}
								</CardContent>
							</Card>

							{/* Lease Terms */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<FileText className="h-5 w-5 text-blue-600" />
										<span>Lease Terms & Conditions</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Important terms and conditions of your lease agreement
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-2">
									{leaseTerms.map((term, index) => (
										<div
											key={index}
											className="flex items-start space-x-2 p-2 rounded-lg bg-blue-50 border border-blue-200"
										>
											<div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
												<span className="text-xs font-semibold text-blue-600">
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

							{/* Important Dates */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Calendar className="h-5 w-5 text-orange-600" />
										<span>Important Dates</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Key dates and deadlines for your lease
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
										<div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-center">
											<div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
												<Calendar className="h-5 w-5 text-emerald-600" />
											</div>
											<p className="text-xs font-medium text-gray-700 mb-1">
												Lease Start
											</p>
											<p className="text-sm font-semibold text-gray-900">
												{selectedLease.startDate
													? new Date(
															selectedLease.startDate
													  ).toLocaleDateString()
													: "N/A"}
											</p>
										</div>
										<div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-center">
											<div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-2">
												<Clock className="h-5 w-5 text-yellow-600" />
											</div>
											<p className="text-xs font-medium text-gray-700 mb-1">
												Lease End
											</p>
											<p className="text-sm font-semibold text-gray-900">
												{selectedLease.endDate
													? new Date(selectedLease.endDate).toLocaleDateString()
													: "N/A"}
											</p>
										</div>
										<div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-center">
											<div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-2">
												<FileText className="h-5 w-5 text-purple-600" />
											</div>
											<p className="text-xs font-medium text-gray-700 mb-1">
												Notice Period
											</p>
											<p className="text-sm font-semibold text-gray-900">
												{selectedLease.noticePeriod} days
											</p>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Lease Records */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									My Lease Records
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Complete list of all your rental leases and their current
									status
								</CardDescription>
							</CardHeader>
							<CardContent>
								{leaseData ? (
									<Table>
										<TableHeader>
											<TableRow className="hover:bg-gray-50">
												<TableHead className="text-xs font-medium text-gray-700">
													Lease ID
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700">
													Tenant
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700">
													Property & Unit
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700">
													Start Date
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700">
													End Date
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700">
													Monthly Rent
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700">
													Status
												</TableHead>
												<TableHead className="text-xs font-medium text-gray-700 text-right">
													Actions
												</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											<TableRow className="hover:bg-gray-50">
												<TableCell className="text-xs">
													<span className="font-mono font-medium">
														LSE-ID: {leaseData.id}
													</span>
												</TableCell>
												<TableCell className="text-xs">
													<div className="flex items-center space-x-2">
														<Avatar className="h-8 w-8">
															<AvatarImage
																src={
																	leaseData.tenant?.profileImage
																		? leaseData.tenant.profileImage.startsWith(
																				"http"
																		  )
																			? leaseData.tenant.profileImage
																			: `http://localhost:5000${leaseData.tenant.profileImage}`
																		: undefined
																}
																alt={`${leaseData.tenant?.firstname ?? ""} ${
																	leaseData.tenant?.lastname ?? ""
																}`}
															/>
															<AvatarFallback className="bg-gray-200 text-gray-600">
																<User className="h-4 w-4" />
															</AvatarFallback>
														</Avatar>
														<div>
															<p className="text-sm font-medium text-gray-900 truncate max-w-[100px]">
																{`${leaseData.tenant?.firstname ?? ""} ${
																	leaseData.tenant?.lastname ?? ""
																}`}
															</p>
															<p className="text-xs text-gray-600">
																ID: {leaseData.tenant?.id ?? "N/A"}
															</p>
														</div>
													</div>
												</TableCell>
												<TableCell className="text-xs">
													<p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
														{leaseData.property?.name ?? "N/A"}
													</p>
													<p className="text-xs text-gray-600">
														{leaseData.property?.totalUnits === 0
															? "Standalone Home"
															: leaseData.unit
															? `Unit: ${leaseData.unit.unitNumber} (ID: ${
																	leaseData.unit.id ?? "N/A"
															  })`
															: "N/A"}
													</p>
												</TableCell>
												<TableCell className="text-xs">
													<div className="flex items-center space-x-2">
														<Calendar className="h-4 w-4 text-gray-600" />
														<span>
															{format(
																new Date(leaseData.startDate),
																"dd/MM/yyyy"
															)}
														</span>
													</div>
												</TableCell>
												<TableCell className="text-xs">
													<div className="flex flex-col space-y-1">
														<span className="text-sm font-medium text-gray-900">
															{format(
																new Date(leaseData.endDate),
																"dd/MM/yyyy"
															)}
														</span>
														{daysUntilExpiry !== null ? (
															<Badge
																className={`text-xs font-semibold ${
																	daysUntilExpiry < 0
																		? "bg-gray-100 text-gray-600"
																		: "bg-orange-100 text-orange-800"
																}`}
															>
																{daysUntilExpiry < 0
																	? `${Math.abs(daysUntilExpiry)} day${
																			Math.abs(daysUntilExpiry) !== 1 ? "s" : ""
																	  } ago`
																	: `${daysUntilExpiry} day${
																			daysUntilExpiry !== 1 ? "s" : ""
																	  } left`}
															</Badge>
														) : (
															<span className="text-xs text-gray-600">N/A</span>
														)}
													</div>
												</TableCell>
												<TableCell className="text-xs">
													<p className="text-sm font-semibold text-emerald-600 truncate max-w-[100px]">
														{leaseData.property?.totalUnits === 0
															? formatCurrency(
																	leaseData.property?.monthlyRent ?? 0
															  )
															: formatCurrency(
																	leaseData.unit?.monthlyRent ?? 0
															  )}
													</p>
												</TableCell>
												<TableCell className="text-xs">
													<Badge
														className={getStatusColor(
															(leaseData.status ?? "active") as LeaseStatus
														)}
													>
														{getStatusLabel(leaseData.status ?? "active")}
													</Badge>
												</TableCell>
												<TableCell className="text-right">
													<div className="flex items-center justify-end space-x-2">
														<Button variant="ghost" size="sm" asChild>
															<Link
																href={`/dashboard/tenant/lease/${leaseData.id}`}
															>
																<Eye className="h-4 w-4 text-gray-600" />
															</Link>
														</Button>
														<Button
															variant="ghost"
															size="sm"
															onClick={handleDownloadPDF}
														>
															<Download className="h-4 w-4 text-gray-600" />
														</Button>
													</div>
												</TableCell>
											</TableRow>
										</TableBody>
									</Table>
								) : (
									<p className="text-xs text-gray-600 italic text-center p-3">
										No lease available.
									</p>
								)}
							</CardContent>
						</Card>

						{/* Lease Actions */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Lease Actions
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Manage your lease agreement
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
									<Button
										asChild
										className="h-16 flex-col space-y-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
									>
										<Link href={`/dashboard/tenant/lease/${leaseData?.id}`}>
											<FileText className="h-5 w-5" />
											<span>Request Renewal</span>
										</Link>
									</Button>
									<Button
										variant="outline"
										onClick={handleDownloadPDF}
										className="h-16 flex-col space-y-1 border-blue-200 hover:bg-blue-50 text-xs"
									>
										<Download className="h-5 w-5 text-blue-600" />
										<span>Download PDF</span>
									</Button>
									<Button
										variant="outline"
										className="h-16 flex-col space-y-1 border-purple-200 hover:bg-purple-50 text-xs"
									>
										<User className="h-5 w-5 text-purple-600" />
										<span>Contact Landlord</span>
									</Button>
								</div>
							</CardContent>
						</Card>
					</>
				)}
			</div>
		</DashboardLayout>
	);
}
