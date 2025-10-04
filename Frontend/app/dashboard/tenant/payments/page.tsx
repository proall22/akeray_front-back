"use client"

import { useState, useEffect } from "react"
import { CreditCard, Plus, Search, Filter, Eye, CheckCircle,Home, Clock, AlertCircle, DollarSign, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import axios from 'axios';
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import api from "@/lib/api";
import { calculateDaysUntil } from '@/lib/date'; 
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import DashboardLayout from "@/components/dashboard-layout"  
import Link from "next/link"  
import { useRouter, useParams } from "next/navigation"; 


interface Payment {
  id: string;
  month: string;
  amount: number;
  leaseId: string;
  referenceNumber:string;
  paidDate: string | null;
   endDate: string | null;
   dueDate: string | null;
  status: 'paid' | 'due' | 'overdue' | 'unpaid'| 'rejected' | 'pending';
  paymentMethod: string | null;
  lease: Lease;
  notes:string;
}

interface Lease {
  id: number;
  tenant: { id: string; avatar?: string; firstname?: string; lastname?: string };
  property: { id: number; name: string ,address:string,deposit:number,totalUnits: number;};
  unit: { id: number; unitNumber: string ,deposit:number};
  propertyId: number;
  unitId: number;
  startDate: string;
  endDate: string;
  rentAmount: number;
  monthlyRent?: number;
}

export default function TenantPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const router = useRouter();
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
   const { tenantId } = useParams();
    const [propertyName, setPropertyName] = useState('');
function getStatusColor(status: string) {
  switch (status) {
    case "paid":
      return "bg-emerald-100 text-emerald-800"
    case "due":
      return "bg-yellow-100 text-yellow-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    case "partial":
      return "bg-orange-100 text-orange-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case "paid":
      return CheckCircle
    case "due":
      return Clock
    case "overdue":
      return AlertCircle
    default:
      return Clock
  }
}

function getMethodLabel(method: string | null) {
  if (!method) return "N/A"
  switch (method) {
    case "bank_transfer":
      return "Bank Transfer"
    case "cash":
      return "Cash"
    case "mobile_money":
      return "Mobile Money"
    default:
      return method
  }
}

useEffect(() => {
    async function fetchPayments() {
      setLoading(true);
      setError("");

      try {
        const res = await api.get<Payment[]>("/tenant/payments");
        const data = Array.isArray(res.data) ? res.data : [];
        setPayments(data);
      } catch (e: any) {
        setError(e?.response?.data?.message || e.message || "Failed to fetch payments");
      } finally {
        setLoading(false);
      }
    }

    fetchPayments();
  }, []);

const eligiblePayments = payments.filter(p =>
  ["due", "unpaid", "rejected"].includes(p.status)
);

const latestPayment = eligiblePayments.sort(
  (a, b) => new Date(b.dueDate || '').getTime() - new Date(a.dueDate || '').getTime()
)[0];

const isButtonDisabled = eligiblePayments.length === 0;


const handleMakePaymentClick = () => {
   if (isButtonDisabled) return; 
  const targetPayment = [...payments]
    .filter((p) => ["due", "unpaid", "rejected"].includes(p.status))
    .sort((a, b) => new Date(b.dueDate || '').getTime() - new Date(a.dueDate || '').getTime())[0];

  if (targetPayment) {
    router.push(`/dashboard/tenant/payments/new?id=${targetPayment.id}`);
  } else {
    router.push(`/dashboard/tenant/payments/new`);
  }
  router.push(`/dashboard/tenant/payments/new?id=${latestPayment.id}`);
  
};


if (loading) {
  return (
    <div className="flex flex-col justify-center items-center h-64 space-y-4">
      <div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
        <div className="w-full h-full bg-white rounded-full m-1"></div>
      </div>
      <p className="text-blue-600 text-sm font-medium animate-pulse">
        <span className="animate-bounce">...</span>
      </p>
    </div>
  );
}
  if (error) return <p className="text-red-600">Error: {error}</p>

const filteredPayments = payments.filter((payment) => {
  const searchLower = searchTerm.toLowerCase();

  const month = payment.month ? payment.month.toLowerCase() : "";
const id = payment.id?.toLowerCase() ?? "";
const property = payment.lease?.property?.name?.toLowerCase() ?? "";
const unit = payment.lease?.unit?.unitNumber?.toLowerCase() ?? "";




  const matchesSearch =
    month.includes(searchLower) ||
    id.includes(searchLower) ||
    property.includes(searchLower) ||
    unit.includes(searchLower);

  const matchesStatus = filterStatus === "all" || payment.status === filterStatus;

  return matchesSearch && matchesStatus;
});


const totalPaid = filteredPayments
  .filter((p) => p.status === "paid")
  .reduce((sum, p) => sum + Number(p.amount), 0);

  

  const dueAmount = filteredPayments
    .filter((p) => p.status === "due")
    .reduce((sum, p) => sum + p.amount, 0)
const unpaidCount = filteredPayments.filter(
  (r) => r.status === "unpaid"
).length;

const paidCount = filteredPayments.filter(
  (r) => r.status === "paid"
).length;

const rejectedCount = filteredPayments.filter(
  (r) => r.status === "rejected"
).length;

const pendingCount = filteredPayments.filter(
  (r) => r.status === "pending"
).length;

  return (
    <DashboardLayout >
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-in fade-in duration-1000">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                My Payments
              </h1>
              <p className="text-lg text-gray-600">Track your rental payments and payment history</p>
              <p className="text-sm text-gray-500">View due dates, payment records, and make new payments</p>
            </div>
<Button
  onClick={handleMakePaymentClick}
  disabled={isButtonDisabled}
  className={`bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300 ${
    isButtonDisabled ? "opacity-50 cursor-not-allowed hover:from-emerald-600 hover:to-blue-600 transform-none" : ""
  }`}
>
  <Plus className="h-4 w-4 mr-2" />
  Make Payment
</Button>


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
											{paidCount}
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
											{unpaidCount}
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
    payments.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
  ).toFixed(1)} ETB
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
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750" style={{ animationFillMode: "forwards" }}>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by month or payment ID..."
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
                <DropdownMenuItem onClick={() => setFilterStatus("due")}>Due</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus("overdue")}>Overdue</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Payments Table */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900" style={{ animationFillMode: "forwards" }}>
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Payment History</CardTitle>
              <CardDescription>
                Complete record of your rental payments and due dates
              </CardDescription>
            </CardHeader>
            <CardContent>
            <Table>
  <TableHeader>
    <TableRow>
      <TableHead>Payment ID</TableHead>
      {/* <TableHead>Property & Unit</TableHead> */}
      <TableHead>Amount</TableHead>
      <TableHead>Due Date</TableHead>
      <TableHead>Paid Date</TableHead>
      <TableHead>Payment Method</TableHead>
      <TableHead>Status</TableHead>
      <TableHead className="text-right">Actions</TableHead>
    </TableRow>
  </TableHeader>

  <TableBody>
    {filteredPayments.map((payment) => {
      const StatusIcon = getStatusIcon(payment.status);
      const isPaid = payment.status === "paid";

      const dueDate = payment.dueDate ? new Date(payment.dueDate) : null;

      const daysUntilDue =
        dueDate !== null
          ? Math.ceil(
              (dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
            )
          : null;

      return (
        <TableRow key={payment.id} className="hover:bg-gray-50">
          <TableCell>
            <span className="font-mono text-sm font-medium">PAY-{payment.id}</span>
          </TableCell>
{/* <TableCell>
  <div>
    <p className="font-medium text-sm">
      {payment.lease?.property?.name ?? "Unknown Property"}
    </p>
    <p className="text-xs text-gray-500">
      Unit {payment.lease?.unit?.unitNumber ?? "N/A"}
    </p>
  </div>
</TableCell> */}


          <TableCell>
            <span className="font-semibold">{payment.amount.toLocaleString()} ETB</span>
          </TableCell>
          <TableCell>
            <div className="text-sm space-y-1">
              {isPaid ? (
                <div className="text-gray-400">No Due Date</div>
              ) : (
                <>
                  <div>{dueDate ? dueDate.toLocaleDateString() : "—"}</div>

                  {daysUntilDue !== null && (
                    <p
                      className={`text-xs font-medium ${
                        daysUntilDue < 0
                          ? "text-red-600"
                          : daysUntilDue === 0
                          ? "text-orange-600"
                          : "text-yellow-600"
                      }`}
                    >
                      {daysUntilDue < 0
                        ? `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) !== 1 ? "s" : ""}`
                        : daysUntilDue === 0
                        ? "Due today"
                        : `${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""} left`}
                    </p>
                  )}
                </>
              )}
            </div>
          </TableCell>

          {/* Paid Date */}
          <TableCell>
            {payment.paidDate ? (
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                <span className="text-sm">
                  {new Date(payment.paidDate).toLocaleDateString()}
                </span>
              </div>
            ) : (
              <span className="text-sm text-gray-400">Not paid</span>
            )}
          </TableCell>

          {/* Payment Method */}
          <TableCell>
            <span className="text-sm">
              {getMethodLabel(payment.paymentMethod)}
            </span>
          </TableCell>

          {/* Status */}
          <TableCell>
            <div className="flex items-center space-x-2">
              <StatusIcon className="h-4 w-4" />
              <Badge className={getStatusColor(payment.status)}>
                {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
              </Badge>
            </div>
          </TableCell>

          {/* Actions */}
          <TableCell className="text-right">
            <div className="flex items-center justify-end space-x-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/tenant/payments/${payment.id}`}>
                  <Eye className="h-4 w-4" />
                </Link>
              </Button>

              {["due", "unpaid", "rejected"].includes(payment.status) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-emerald-600"
                  asChild
                >
                  <Link href={`/dashboard/tenant/payments/new?id=${payment.id}`}>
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
        {filteredPayments.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No payments found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || filterStatus !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "No payment records available yet."}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}