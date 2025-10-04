"use client";

import { useState,useEffect } from "react";
import {
	Home,
	Search,
	Filter,
	Eye,
	Clock,
	CheckCircle,
	AlertCircle,
	Calendar,
	Building,
	DollarSign,
	XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import api from "@/lib/api"; 
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useRouter } from 'next/navigation';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DashboardLayout from "@/components/dashboard-layout";

interface PurchaseRequest {
  id: string; 
  sale: Sale;
  status: string;
}
interface Sale {
  id: string;
  propertyId: number;
  unitId: number;
  fullName: string;
  phone: string;
  email: string;
  salePrice: number;
  status: string;
  purchaseType: string; 
  createdAt: string;    
  tenant: {
    id: string;
    firstname: string;
    lastname: string;
    profileImage?: string; 
  };
  property: {
    id: number;
    name: string;
    address: string;
    salePrice: number;
  };

  unit: {
    id: number;
    unitNumber: string; 
    salePrice: number;
    area: string;
    bedrooms: number;
    bathrooms: number;
    size: number;
  };

  agreement: {
    closingDate: string;
    titleTransferFee: number;
    legalFee: number;
    registrationFee: number;
  };
}



export default function PurchaseRequestsPage() {
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
   const router = useRouter(); 
    const [openRejectDialogId, setOpenRejectDialogId] = useState<string | null>(null);
   const [rejectionReason, setRejectionReason] = useState<string>("");
   

  useEffect(() => {
    async function fetchPurchaseRequests() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<PurchaseRequest[]>("/admin/purchase-payments");
        setPurchaseRequests(res.data);
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load purchase requests");
      } finally {
        setLoading(false);
      }
    }
    fetchPurchaseRequests();
  }, []);

  const handleStatusUpdate = async (
	purchaseId: string,
	newStatus: "verified" | "rejected",
	reason?: string
  ) => {
	try {
	  const response = await api.patch(`/purchase-payments/${purchaseId}/verify`, {
		status: newStatus,
		rejectionReason: reason,  
	  });
  
	  if (response.status !== 200) {
		throw new Error("Failed to update payment status");
	  }
  
	  setPurchaseRequests((prev) =>
		prev.map((request) =>
		  request.id === purchaseId
			? { ...request, status: newStatus === "verified" ? "paid" : "rejected" }
			: request
		)
	  );
  
	  toast.success(
		`Payment ${newStatus === "verified" ? "paid" : "rejected"} successfully`
	  );
	} catch (err: any) {
	  console.error("Status update failed", err);
	  toast.error(err?.message || "Could not update status");
	}
  };
  
const filteredRequests = purchaseRequests.filter((request) => {
  const matchesSearch =
    (request.sale.property?.name || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase()) ||
    (request.sale.unit?.unitNumber || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase()) ||
    request.id.toLowerCase().includes(searchTerm.toLowerCase());

  const matchesStatus = filterStatus === "all" || request.sale.status === filterStatus;

  return matchesSearch && matchesStatus;
});


	const getStatusColor = (status: string) => {
		switch (status) {
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "approved":
				return "bg-emerald-100 text-emerald-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			case "completed":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "pending":
				return Clock;
			case "approved":
				return CheckCircle;
			case "rejected":
				return AlertCircle;
			case "completed":
				return CheckCircle;
			default:
				return Clock;
		}
	};

const unpiadCount = filteredRequests.filter(
  (r) => r.status === "unpaid"
).length;

const piadCount = filteredRequests.filter(
  (r) => r.status === "paid"
).length;

const rejectedCount = filteredRequests.filter(
  (r) => r.status === "rejected"
).length;

const tenantCount = new Set(
  purchaseRequests.map((req) => req.sale.tenant?.id)
).size;

const totalAmount = purchaseRequests.reduce(
  (sum, r) => sum + r.sale.salePrice,
  0
);

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
							 የሽያጭ ክትትል / Sales Tracking
							</h1>
							<p className="text-lg text-gray-600">
								የሽያጭ እድሎች እና ደንበኞች ያስተዳድሩ / Manage sales leads and prospects
							</p>
							<p className="text-sm text-gray-500">
								View responses from property owners and next steps
							</p>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-yellow-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Unpiad Pending Requests
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{unpiadCount}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-yellow-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Clock className="h-8 w-8 text-yellow-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Paid Approved Requests
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{piadCount}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<CheckCircle className="h-8 w-8 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Customer
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{tenantCount}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Home className="h-8 w-8 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-purple-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Sale Price Amount
										</p>
									<p className="text-3xl font-bold text-gray-900">
                                     {(totalAmount / 1000).toFixed(0)}K ETB
                            </p>

									</div>
									<div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<DollarSign className="h-8 w-8 text-purple-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Search and Filter */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900"
					style={{ animationFillMode: "forwards" }}
				>
					<div className="flex flex-col sm:flex-row gap-4">
						<div className="relative flex-1">
							<Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
							<Input
								placeholder="Search by property, unit, or request ID..."
								className="pl-10"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
						<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="outline"
										className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
									>
										<Filter className="h-4 w-4 mr-2" />
										Status: {filterStatus === "all" ? "All" : filterStatus}
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuItem onClick={() => setFilterStatus("all")}>
										All Status
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => setFilterStatus("paid")}>
										Paid
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => setFilterStatus("unpaid")}>
										Pending
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => setFilterStatus("overdue")}>
										Overdue
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
					</div>
				</div>

				{/* Requests Table */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1100"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="text-xl">
								Purchase Request History
							</CardTitle>
							<CardDescription>
								All your property purchase applications and their current status
							</CardDescription>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Request ID</TableHead>
                    	<TableHead>Customer</TableHead>
										<TableHead>Property & Unit</TableHead>
										<TableHead>Sale Price</TableHead>
										<TableHead>Submitted Date</TableHead>
										<TableHead>Closing Date</TableHead>
										<TableHead>Purchase Type</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
  {filteredRequests.map((request) => {
    const StatusIcon = getStatusIcon(request.sale.status);

    return (
      <TableRow key={request.id} className="hover:bg-gray-50">
        <TableCell>
          <span className="font-mono text-sm font-medium">{request.id}</span>
        </TableCell>
         <TableCell>
  <div className="flex items-center space-x-3">
										<Avatar className="h-16 w-16 ring-4 ring-blue-200">
  <AvatarImage
    src={
      request.sale.tenant?.profileImage
        ?  request.sale.tenant?.profileImage.startsWith("http")
          ?  request.sale.tenant?.profileImage
          : `http://localhost:5000${request.sale.tenant.profileImage}`
        : undefined
    }
    alt={`${request?.sale.tenant?.firstname ?? ""} ${request?.sale.tenant?.lastname ?? ""}`.trim()}
  />
  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-emerald-500 text-white font-bold text-lg">
    {(request?.sale.tenant?.firstname ?? "U")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()}
  </AvatarFallback>
</Avatar>

    <div>
      <p className="font-medium text-sm">
        {request.sale.tenant.firstname} {request.sale.tenant.lastname}
      </p>
      <p className="text-xs text-gray-500">ID: {request.sale.tenant.id}</p>
    </div>
  </div>
</TableCell>

        <TableCell>
          <div>
            <p className="font-medium text-sm">{request.sale.property?.name || "N/A"}</p>
            <p className="text-xs text-gray-500">
              Unit: {request.sale.unit?.unitNumber || "Standalone Home"}
            </p>
          </div>
        </TableCell>
        <TableCell>
          <span className="font-semibold text-emerald-600">
            {request.sale.salePrice?.toLocaleString() || "N/A"} ETB
          </span>
        </TableCell>
    <TableCell>
  <div className="flex items-center space-x-2">
    <Calendar className="h-4 w-4 text-gray-400" />
    <span className="text-sm">
      {request.sale.createdAt
        ? new Date(request.sale.createdAt).toLocaleDateString()
        : "—"}
    </span>
  </div>
</TableCell>
<TableCell>
  <span className="text-sm">
    {request.sale.agreement?.closingDate
      ? new Date(request.sale.agreement.closingDate).toLocaleDateString()
      : "—"}
  </span>
</TableCell>

        <TableCell>
          <Badge variant="outline" className="capitalize">
            {request.sale.purchaseType?.replace("-", " ") || "N/A"}
          </Badge>
        </TableCell>
        <TableCell>
          <div className="flex items-center space-x-2">
            <StatusIcon className="h-4 w-4" />
            <Badge className={getStatusColor(request.status)}>
              {request.status || "N/A"}
            </Badge>
          </div>
        </TableCell>
<TableCell className="text-right">
  {(request.status === 'unpaid'|| request.status === 'pending') ? (
    <div className="flex justify-end items-center space-x-3">
      {/* Approve */}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => handleStatusUpdate(request.id, 'verified')}
        title="Approve"
      >
        <CheckCircle className="h-5 w-5 text-green-600 hover:text-green-800" />
      </Button>

      {/* Reject Dialog */}
      <Dialog
        open={openRejectDialogId === request.id}
        onOpenChange={(open) => {
          if (!open) {
            setOpenRejectDialogId(null);
            setRejectionReason('');
          }
        }}
      >
        <DialogTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            title="Reject"
            onClick={() => setOpenRejectDialogId(request.id)}
          >
            <XCircle className="h-5 w-5 text-red-600 hover:text-red-800" />
          </Button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Payment</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this payment. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Enter rejection reason"
            rows={4}
          />

          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpenRejectDialogId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await handleStatusUpdate(request.id, 'rejected', rejectionReason);
                setOpenRejectDialogId(null);
                setRejectionReason('');
              }}
              disabled={!rejectionReason.trim()}
            >
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Button */}
      <Button
        variant="ghost"
        size="icon"
        title="View"
        onClick={() => router.push(`/dashboard/admin/sales/${request.id}`)}
      >
        <Eye className="h-5 w-5" />
      </Button>
    </div>
  ) : (
    <div className="flex justify-end">
      <Button
        variant="ghost"
        size="icon"
        title="View"
        onClick={() => router.push(`/dashboard/admin/sales/${request.id}`)}
      >
        <Eye className="h-5 w-5" />
      </Button>
    </div>
  )}
</TableCell>
      </TableRow>
    );
  })}
</TableBody>

							</Table>
						</CardContent>
					</Card>
				</div>

				{/* Empty State */}
				{filteredRequests.length === 0 && (
					<Card className="text-center py-12">
						<CardContent>
							<Home className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-2">
								No purchase requests found
							</h3>
							<p className="text-gray-600 mb-4">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "You haven't submitted any purchase requests yet."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
