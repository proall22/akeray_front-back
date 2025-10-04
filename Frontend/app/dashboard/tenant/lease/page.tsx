"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Download,
  Home,
  MapPin,
  User,
  Calendar,
  Clock,Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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
import { format } from "date-fns";
import { UserIcon } from "@heroicons/react/24/solid";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import DashboardLayout from "@/components/dashboard-layout";
import { useParams } from "next/navigation";
import api from "@/lib/api";
 import Link from "next/link";
 import { jsPDF } from "jspdf";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
  profileImage:string
};
type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";
export default function TenantLeasePage() {
 const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const { tenantId } = useParams();
  const [leaseData, setLeaseData] = useState<Lease | null>(null);
  const [tenantLeases, setTenantLeases] = useState<Lease[]>([]);
  const [selectedLeaseId, setSelectedLeaseId] = useState<string | undefined>(undefined);
  const [ownerData, setOwnerData] = useState<Owner | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const today = new Date();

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
    leaseData && leaseData.endDate
      ? Math.ceil(
          (new Date(leaseData.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      : null;

  const handleDownloadPDF = async () => {
    if (!selectedLease) return;
    const doc = new jsPDF();
    await generateLeasePDF(selectedLease, doc, 20);
    doc.save(`lease-${selectedLease.id}.pdf`);
  };

  const handleDownloadAllPDFs = async () => {
    const doc = new jsPDF();
    let yOffset = 20;

    for (const lease of tenantLeases) {
      yOffset = await generateLeasePDF(lease, doc, yOffset);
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
  const logoUrl = "https://via.placeholder.com/150x50.png?text=Koket+Logo"; // Replace with actual logo URL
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
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.text("Koket Investment", pageWidth / 2, yOffset, { align: "center" });
  yOffset += 15;

  // Lease title
  doc.setFontSize(18);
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

  doc.text(`Tenant: ${lease.tenant}`, 20, yOffset);
  yOffset += 8;

  doc.text(`Landlord: ${ownerData?.firstname ?? "N/A"}`, 20, yOffset);
  yOffset += 8;

  doc.text(
    `Lease Period: ${new Date(lease.startDate).toLocaleDateString()} to ${new Date(lease.endDate).toLocaleDateString()}`,
    20,
    yOffset
  );
  yOffset += 8;

  // Handle rent and deposit conditionally
  const monthlyRent =
    lease.unit?.monthlyRent ?? lease.property?.monthlyRent ?? 0;
  const deposit = lease.unit?.deposit ?? lease.property?.deposit ?? 0;

  doc.text(`Monthly Rent: ${monthlyRent.toLocaleString()} ETB`, 20, yOffset);
  yOffset += 8;

  doc.text(`Deposit: ${deposit.toLocaleString()} ETB`, 20, yOffset);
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



  const handleDownload = () => {
    const fileUrl = "http://localhost:5000/uploads/Linux.pdf";
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = "lease-agreement.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

function getStatusColor(status: LeaseStatus): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'expired':
      return 'bg-red-100 text-red-800';
    case 'terminated':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-200 text-gray-600';
  }
}
  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Active"
      case "expiring":
        return "Expiring Soon"
      case "expired":
        return "Expired"
      case "terminated":
        return "Terminated"
      default:
        return status
    }
  }
  return (
    <DashboardLayout>
      <div className="space-y-8 min-h-[70vh]">
        {/* Loading State */}
        {loading && (
          <div className="flex flex-col justify-center items-center h-64 space-y-4">
            <div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
              <div className="w-full h-full bg-white rounded-full m-1"></div>
            </div>
            <p className="text-blue-600 text-sm font-medium animate-pulse">
              <span className="animate-bounce">...</span>
            </p>
          </div>
        )}

        {/* Error or No Lease Found */}
        {!loading && error && (
          <div className="flex flex-col justify-center items-center h-48 space-y-4 p-6 bg-red-50 border border-red-200 rounded-lg text-red-700 text-center">
            <User className="h-10 w-10 mx-auto mb-2" />
            <p className="text-lg font-semibold">{error}</p>
            <p className="text-sm">Please contact support or your property manager for assistance.</p>
          </div>
        )}

        {/* Main Content */}
        {!loading && !error && leaseData && (
          <>
            {/* Header */}
            <div className="animate-in fade-in duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                    My Lease Agreement
                  </h1>
                 <p className="text-base sm:text-lg text-gray-600">
										View and manage all your lease agreements
									</p>
                <p className="text-sm text-gray-500">
										Select a lease to view details and download documents
									</p>
                </div>
               <div className="flex flex-col sm:flex-row sm:items-center gap-3">
									<Button
										variant="outline"
										onClick={handleDownloadAllPDFs}
										className="!border-emerald-300 hover:bg-emerald-50 bg-transparent"
									>
										<Download className="h-4 w-4 mr-2" />
										All PDFs
									</Button>
									<Button
										onClick={handleDownloadPDF}
										className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
									>
										<Download className="h-4 w-4 mr-2" />
										Current PDF
									</Button>
								</div>
              </div>
                 <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
								<div className="flex-1">
									<Select
										value={selectedLeaseId}
										onValueChange={setSelectedLeaseId}
									>
										<SelectTrigger className="w-full h-12 text-left">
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
										className="border-gray-300 hover:bg-gray-50"
									>
										<ChevronLeft className="h-5 w-5" />
									</Button>
									<Button
										variant="outline"
										size="icon"
										onClick={() => handleNavigateLease("next")}
										className="border-gray-300 hover:bg-gray-50"
									>
										<ChevronRight className="h-5 w-5" />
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
                    <Home className="h-6 w-6 text-emerald-600" />
                    <span>Lease Overview</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Property</p>
                      <p className="text-lg font-semibold text-gray-900">
                       {selectedLease.property.name}
                      </p>
                     <p className="text-sm text-gray-600 flex items-center">
  <MapPin className="h-4 w-4 mr-1" />
  {selectedLease?.property?.totalUnits === 0
    ? "Standalone Home"
    : selectedLease?.unit?.unitNumber ?? "N/A"}
</p>

                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Lease Period</p>
                     <p className="text-sm font-semibold text-gray-900">
    {new Date(selectedLease.startDate).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })}
  </p>

  <p className="text-sm text-gray-600">
    to{" "}
    {new Date(selectedLease.endDate).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })}
  </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Monthly Rent</p>
   <p className="text-lg font-bold text-emerald-600">
  {selectedLease?.property?.totalUnits === 0
    ? selectedLease?.property?.monthlyRent
      ? Number(selectedLease.property.monthlyRent).toLocaleString()
      : "0"
    : selectedLease?.unit?.monthlyRent
      ? Number(selectedLease.unit.monthlyRent).toLocaleString()
      : "0"}{" "}
  ETB
</p>


                  <p className="text-sm text-gray-600">
  Deposit:{" "}
  {selectedLease?.property?.totalUnits === 0
    ? selectedLease?.property?.deposit?.toLocaleString() ?? "0"
    : selectedLease?.unit?.deposit?.toLocaleString() ?? "0"}{" "}
  ETB
</p>

                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">Status</p>
                      <Badge className="bg-emerald-100 text-emerald-800 font-semibold">
                        {selectedLease.status || "N/A"}
                      </Badge>
                      <p className="text-sm text-yellow-600">
                        {daysUntilExpiry !== null
                          ? `${daysUntilExpiry} days remaining`
                          : "N/A"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Lease Terms */}
              <div
                className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
                style={{ animationFillMode: "forwards" }}
              >
                <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-3 text-xl">
                      <FileText className="h-6 w-6 text-blue-600" />
                      <span>Lease Terms & Conditions</span>
                    </CardTitle>
                    <CardDescription>
                      Important terms and conditions of your lease agreement
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {leaseTerms.map((term, index) => (
                        <div
                          key={index}
                          className="flex items-start space-x-3 p-3 rounded-xl bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100"
                        >
                          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-xs font-bold text-blue-600">
                              {index + 1}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{term}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Landlord Information */}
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
  <AvatarImage
    src={
      ownerData.profileImage
        ? ownerData.profileImage.startsWith('http')
          ? ownerData.profileImage
          : `http://localhost:5000${ownerData.profileImage}`
        : undefined
    }
    alt={`${ownerData.firstname ?? ''} ${ownerData.lastname ?? ''}`}
  />
  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold text-lg">
    {ownerData.firstname?.charAt(0) ?? ''}
    {ownerData.lastname?.charAt(0) ?? ''}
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
                        <Separator />

										<div className="space-y-3">
											<h4 className="font-semibold text-gray-900">
												Emergency Contact
											</h4>
											<div className="flex items-center space-x-3 p-3 rounded-xl bg-red-50 border border-red-100">
												<div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
													<span className="text-red-600 font-bold">🚨</span>
												</div>
												<div>
													<p className="text-sm font-medium text-gray-900">
														+251-911-654321
													</p>
													<p className="text-xs text-gray-500">
														24/7 Emergency Line
													</p>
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
          </>
        )}
<div>
     {/* Leases Table */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900" style={{ animationFillMode: "forwards" }}>
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">My Lease Records</CardTitle>
              <CardDescription>
                Complete list of all your rental leases and their current status
              </CardDescription>
            </CardHeader>
            <CardContent>
          {leaseData ? (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Lease ID</TableHead>
        <TableHead>Tenant(Me)</TableHead>
        <TableHead>Property & Unit</TableHead>
        <TableHead>Start Date</TableHead>
        <TableHead>End Date</TableHead>
        <TableHead>Monthly Rent</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Actions</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow key={leaseData.id} className="hover:bg-gray-50">
        <TableCell>
          LSE-ID: <span className="font-mono text-sm font-medium">{leaseData.id}</span>
        </TableCell>
        <TableCell>
          <div className="flex items-center space-x-3">
            <Avatar>
              <AvatarImage
                src={
                  leaseData.tenant?.profileImage
                    ? leaseData.tenant.profileImage.startsWith('http')
                      ? leaseData.tenant.profileImage
                      : `http://localhost:5000${leaseData.tenant.profileImage}`
                    : undefined
                }
                alt={`${leaseData.tenant?.firstname ?? ''} ${leaseData.tenant?.lastname ?? ''}`}
              />
              <AvatarFallback>
                <UserIcon className="w-6 h-6 text-gray-400" />
              </AvatarFallback>
            </Avatar>
            <div>
              <span className="font-medium">
                {`${leaseData.tenant?.firstname ?? ''} ${leaseData.tenant?.lastname ?? ''}`}
              </span>
              <br />
              <span className="text-xs text-gray-500">
                ID: {leaseData.tenant?.id ?? '?'}
              </span>
            </div>
          </div>
        </TableCell>
        <TableCell>
          <div className="text-sm space-y-1">
            <p>
              <span className="text-gray-900 font-medium">
                {leaseData.property?.name || "N/A"}
              </span>{" "}
              <span className="text-sm text-gray-500">
                (ID: {leaseData.property?.id ?? "N/A"})
              </span>
            </p>
            <p>
              <span className="font-semibold text-gray-700">Unit:</span>{" "}
              <span className="text-xs text-gray-500">
                {leaseData.property?.totalUnits === 0
                  ? "Standalone Home"
                  : leaseData.unit
                  ? <>
                      {leaseData.unit.unitNumber
                        ? `Unit: ${leaseData.unit.unitNumber} `
                        : "Unit: N/A "}
                      ID: {leaseData.unit.id ?? "N/A"}
                    </>
                  : "N/A"}
              </span>
            </p>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <span className="text-sm">{leaseData.startDate}</span>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex flex-col space-y-1">
            <span className="font-medium text-gray-800">
              {leaseData.endDate
                ? format(new Date(leaseData.endDate), "dd/MM/yyyy")
                : "N/A"}
            </span>
            {leaseData.endDate ? (() => {
              const days = Math.ceil(
                (new Date(leaseData.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
              );
              const isExpired = days < 0;
              return (
                <span
                  className={`inline-block w-fit px-2 py-0.5 rounded-md text-xs font-semibold ${
                    isExpired ? "bg-gray-100 text-gray-500" : "bg-red-100 text-yellow-600"
                  }`}
                >
                  {isExpired
                    ? `${Math.abs(days)} day${Math.abs(days) !== 1 ? "s" : ""} ago`
                    : `${days} day${days !== 1 ? "s" : ""} left`}
                </span>
              );
            })() : <span>N/A</span>}
          </div>
        </TableCell>
        <TableCell>
          <p className="text-lg font-bold text-emerald-600">
            {leaseData.property?.totalUnits === 0
              ? leaseData.property?.monthlyRent
                ? Number(leaseData.property.monthlyRent).toLocaleString()
                : "0"
              : leaseData.unit?.monthlyRent
              ? Number(leaseData.unit.monthlyRent).toLocaleString()
              : "0"}{" "}
            ETB
          </p>
        </TableCell>
        <TableCell>
          <Badge className={getStatusColor((leaseData.status ?? "active") as LeaseStatus)}>
            {getStatusLabel(leaseData.status ?? "active")}
          </Badge>
        </TableCell>
        <TableCell className="text-right">
          <div className="flex items-center justify-end space-x-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/dashboard/tenant/lease/${leaseData.id}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" size="sm">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
) : (
  <div className="p-6 text-center text-gray-500 font-semibold">
    No lease available.
  </div>
)}

            </CardContent>
          </Card>
        </div>
</div>

                {/* Important Dates */}

        {leaseData ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1000" style={{ animationFillMode: "forwards" }}>
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-3 text-xl">
                <Calendar className="h-6 w-6 text-orange-600" />
                <span>Important Dates</span>
              </CardTitle>
              <CardDescription>Key dates and deadlines for your lease</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-6 rounded-2xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-100">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                    <Calendar className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Lease Start</h3>
                  <p className="text-lg font-bold text-emerald-600"> {leaseData.startDate ? new Date(leaseData.startDate).toLocaleDateString() : 'N/A'}</p>
                  <p className="text-sm text-gray-500">Agreement began</p>
                </div>
                <div className="text-center p-6 rounded-2xl bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-100">
                  <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-4">
                    <Clock className="h-8 w-8 text-yellow-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Lease End</h3>
                  <p className="text-lg font-bold text-yellow-600"> {leaseData.endDate ? new Date(leaseData.endDate).toLocaleDateString() : 'N/A'}</p>
                  <p className="text-sm text-gray-500">{daysUntilExpiry}  days remaining</p>
                </div>
                <div className="text-center p-6 rounded-2xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
                  <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-8 w-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Notice Period</h3>
                  <p className="text-lg font-bold text-purple-600">{leaseData.noticePeriod} days</p>
                  <p className="text-sm text-gray-500">Required for termination</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        ) : (
  <Card className="p-6 text-center shadow-md border bg-white">
    <p className="text-gray-500 italic"></p>
  </Card>
)}
	{/* Lease Actions */}
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-lg border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="text-xl">Lease Actions</CardTitle>
								<CardDescription>Manage your lease agreement</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
									<Button
										asChild
										className="h-20 flex-col space-y-2 bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
									>
										<Link
											href={`/dashboard/tenant/lease/${leaseData?.id}`}
										>
											<FileText className="h-6 w-6" />
											<span className="text-sm">Request Renewal</span>
										</Link>
									</Button>
									<Button
										variant="outline"
										onClick={handleDownloadPDF}
										className="h-20 flex-col space-y-2 bg-transparent border-blue-200 hover:bg-blue-50"
									>
										<Download className="h-6 w-6 text-blue-600" />
										<span className="text-sm">Download PDF</span>
									</Button>
									<Button
										variant="outline"
										className="h-20 flex-col space-y-2 bg-transparent border-purple-200 hover:bg-purple-50"
									>
										<User className="h-6 w-6 text-purple-600" />
										<span className="text-sm">Contact Landlord</span>
									</Button>
								</div>
							</CardContent>
						</Card>
					</div>
      </div>

    </DashboardLayout>
  );
}
