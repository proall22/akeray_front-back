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
	CreditCard,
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
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useRouter } from 'next/navigation';
import api from "@/lib/api"; 
import Link from "next/link" 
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
  totalCost:number;
  paymentMethod: string; 
}
interface Sale {
  id: string;
  propertyId: number;
  unitId: number;
  totalCost:number;
  fullName: string;
  phone: string;
  email: string;
  salePrice: number;
  status: string;
  paymentMethod: string; 
  createdAt: string;    

  property: {
    id: number;
    name: string;
    address: string;
    salePrice: number;
	deposit:number;
  };

  unit: {
    id: number;
    unitNumber: string; 
    salePrice: number;
    area: string;
    bedrooms: number;
    bathrooms: number;
	deposit:number;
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
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    async function fetchPurchaseRequests() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<PurchaseRequest[]>("/tenant/my-requests");
        setPurchaseRequests(res.data);
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load purchase requests");
      } finally {
        setLoading(false);
      }
    }
    fetchPurchaseRequests();
  }, []);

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
			case "unpaid":
				return "bg-yellow-100 text-yellow-800";
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			case "overdue":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "unpaid":
				return Clock;
			case "paid":
				return CheckCircle;
			case "rejected":
				return AlertCircle;
			case "overdue":
				return CheckCircle;
			default:
				return Clock;
		}
	};

const unpiadCount = filteredRequests.filter(
  (r) => r.status === "unpaid"
).length;

const pendingCount = filteredRequests.filter(
  (r) => r.status === "pending"
).length;

const piadCount = filteredRequests.filter(
  (r) => r.status === "paid"
).length;

const rejectedCount = filteredRequests.filter(
  (r) => r.status === "rejected"
).length;

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								My Purchase Requests
							</h1>
							<p className="text-lg text-gray-600">
								Track your property purchase applications and their status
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
											Pending Requests
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{pendingCount}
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
										 Approved Requests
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
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
										 Unpaid Requests
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{unpiadCount}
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
											Rejected Requests
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{rejectedCount}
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
											Total Amount
										</p>
									<p className="text-3xl font-bold text-gray-900">
  {(
    purchaseRequests.reduce((sum, r) => sum + Number(r.totalCost ?? 0), 0)
  ).toFixed(1)}
  ETB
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
                <Button variant="outline" className="border-emerald-300 hover:bg-emerald-50 bg-transparent">
                  <Filter className="h-4 w-4 mr-2" />
                  Status: {filterStatus === "all" ? "All" : filterStatus}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setFilterStatus("all")}>All Status</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("paid")}>Paid</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("unpaid")}>Unpiad</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("overdue")}>Overdue</DropdownMenuItem>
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
      <TableHead>Property & Unit</TableHead>
      <TableHead>Sale Price</TableHead>
      <TableHead>Paid Date</TableHead>
      <TableHead>Due Date</TableHead>
      <TableHead>Purchase Method</TableHead>
      <TableHead>Status</TableHead>
      <TableHead className="text-right">Actions</TableHead>
    </TableRow>
  </TableHeader>

  <TableBody>
    {filteredRequests.map((request) => {
      const StatusIcon = getStatusIcon(request.sale.status);

      const closingDate = request.sale.agreement?.closingDate
        ? new Date(request.sale.agreement.closingDate)
        : null;

      const daysUntilDue = closingDate
        ? Math.ceil((closingDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : null;

      const isPaid = request.status === 'paid';

      return (
        <TableRow key={request.id} className="hover:bg-gray-50">
          {/* Request ID */}
          <TableCell>
            <span className="font-mono text-sm font-medium">{request.id}</span>
          </TableCell>

          {/* Property & Unit */}
          <TableCell>
            <div>
              <p className="font-medium text-sm">{request.sale.property?.name || "N/A"}</p>
              <p className="text-xs text-gray-500">
                Unit: {request.sale.unit?.unitNumber || "Standalone Home"}
              </p>
            </div>
          </TableCell>

          {/* Sale Price */}
<TableCell>
  <span className="font-semibold text-emerald-600">
    {(Number(request?.totalCost) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
  </span>
</TableCell>



          {/* Paid Date */}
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

          {/* Due Date */}
          <TableCell>
            <div className="text-sm space-y-1">
              {/* If paid, hide the due date */}
              {isPaid ? (
                <div className="text-gray-400">No Due Date</div>
              ) : (
                <>
                  <div>
                    {closingDate ? closingDate.toLocaleDateString() : '—'}
                  </div>

                  {/* Status below date */}
                  {daysUntilDue !== null && (
                    <p
                      className={`text-xs font-medium ${
                        daysUntilDue < 0
                          ? 'text-red-600'
                          : daysUntilDue === 0
                          ? 'text-orange-600'
                          : 'text-yellow-600'
                      }`}
                    >
                      {daysUntilDue < 0
                        ? `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) !== 1 ? 's' : ''}`
                        : daysUntilDue === 0
                        ? 'Due today'
                        : `${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''} left`}
                    </p>
                  )}
                </>
              )}
            </div>
          </TableCell>

          {/* Purchase Method */}
          <TableCell>
            <Badge variant="outline" className="capitalize">
              {request.paymentMethod?.replace("-", " ") || "N/A"}
            </Badge>
          </TableCell>

          {/* Status */}
          <TableCell>
            <div className="flex items-center space-x-2">
              <StatusIcon className="h-4 w-4" />
              <Badge className={getStatusColor(request.status)}>
                {request.status || "N/A"}
              </Badge>
            </div>
          </TableCell>

          {/* Actions */}
          <TableCell className="text-right">
            <div className="flex items-center justify-end space-x-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/tenant/purchase-requests/${request.id}`}>
                  <Eye className="h-4 w-4" />
                </Link>
              </Button>

              {["due", "unpaid", "rejected"].includes(request.status) && (
                <Button variant="ghost" size="sm" className="text-emerald-600" asChild>
                  <Link href={`/dashboard/tenant/purchase-requests/new?id=${request.id}`}>
                    <CreditCard className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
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
