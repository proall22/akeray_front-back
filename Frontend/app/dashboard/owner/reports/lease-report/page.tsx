"use client";

import { useState ,useEffect} from "react";
import {
	FileText,
	Download,
	Building,
	Calendar,
	TrendingUp,
	Clock,Bell,
	ArrowLeft,
	AlertTriangle,
	Eye,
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
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { format, addDays, parseISO } from "date-fns";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import { useParams } from "next/navigation"; 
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

import api from "../../../../../lib/api";
import { UserIcon } from "@heroicons/react/24/solid";


interface Lease {
  id: number
  tenant: { id: string, profileImage?: string , firstname?:string ,lastname?:string }
  property: { id:number, name: string }
  unit: { name: string,id?:number,monthlyRent?: number; }
  startDate: string
  endDate: string
  rentAmount: number
   monthlyRent?: number;
  status: LeaseStatus;
}
interface Property {
  id: string;
  name: string;
  units: Unit[];
  totalUnits: number;
  myproPertiesCount: number;
} 

interface Unit {
  id: string;
  monthlyRent: number;
   status: "occupied" | "vaccunt"
  
}
type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";


interface RenewalItem {
  month: string;       
  renewed: number;    
  expired: number;  
  rate: number;       
}

const renewalHistory: RenewalItem[] = [
  { month: "August 2025", renewed: 12, expired: 3, rate: 80 },
  { month: "July 2025", renewed: 7, expired: 5, rate: 58 },
  { month: "June 2025", renewed: 15, expired: 0, rate: 100 },
];

export default function LeaseReportPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
const [leases, setLeases] = useState<Lease[]>([])
const [properties, setProperties] = useState<Property[]>([]);
const [error, setError] = useState<string | null>(null)
const [loading, setLoading] = useState(true)
const today = new Date();

const activeLeasesCount = leases.filter(lease => {
  if (!lease.startDate || !lease.endDate) return false;
  const start = new Date(lease.startDate);
  const end = new Date(lease.endDate);
  return start <= today && today <= end;
}).length;

const params = useParams();
const ownerId = params.ownerId;




useEffect(() => {
  const fetchLeases = async () => {
    try {
      setLoading(true);
      const response = await api.get<Lease[]>('/owner/leases'); 
      setLeases(response.data);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to fetch leases");
      setLeases([]); 
    } finally {
      setLoading(false);
    }
  };

  fetchLeases();
}, []); 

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

 const filteredLeases = leases.filter(lease => {
  const matchesSearch = !searchTerm || lease.id.toString().includes(searchTerm);
  const matchesStatus = filterStatus === "all" || lease.status === filterStatus;
  return matchesSearch && matchesStatus;
});

const activeLeases = filteredLeases.filter(l => l.status === "active").length;
const expiringLeases = filteredLeases.filter(l => l.status === "expiring").length;
const totalRevenue = filteredLeases.reduce((sum, lease) => sum + lease.rentAmount, 0);


	  const getExpiryPeriod = (days: number) => {
  if (days <= 7) return "Expiring in 0–7 days";
  if (days <= 30) return "Expiring in 8–30 days";
  return "Expiring in 30+ days";
};

const expiryTimelineMap: Record<string, { count: number; leases: string[] }> = {};

leases.forEach((lease) => {
  if (!lease.endDate) return;

  const daysUntilExpiry = Math.ceil(
    (new Date(lease.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  const period = getExpiryPeriod(daysUntilExpiry);

  if (!expiryTimelineMap[period]) {
    expiryTimelineMap[period] = { count: 0, leases: [] };
  }

  const tenantName = `${lease.tenant?.firstname ?? ""} ${lease.tenant?.lastname ?? ""}`.trim();

  expiryTimelineMap[period].count += 1;
  expiryTimelineMap[period].leases.push(`${tenantName} (in ${daysUntilExpiry} days)`);
});

const expiryTimeline = Object.entries(expiryTimelineMap).map(([period, data]) => ({
  period,
  count: data.count,
  leases: data.leases,
}));

	const [dateRange, setDateRange] = useState<any>(null);
	const [propertyFilter, setPropertyFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");

	const getDaysRemainingColor = (days: number) => {
		if (days <= 30) return "text-red-600";
		if (days <= 90) return "text-yellow-600";
		return "text-emerald-600";
	};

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
							<Link href="/dashboard/owner/reports">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Reports
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Lease Report
							</h1>
							<p className="text-lg text-gray-600">
								Comprehensive analysis of lease agreements and renewals
							</p>
							<p className="text-sm text-gray-500">
								Monitor lease expiry dates, renewal rates, and tenant retention
							</p>
						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
							>
								<Download className="h-4 w-4 mr-2" />
								Export PDF
							</Button>
							<Button
								variant="outline"
								className="border-blue-300 hover:bg-blue-50 bg-transparent"
							>
								<Download className="h-4 w-4 mr-2" />
								Export Excel
							</Button>
						</div>
					</div>
				</div>

				{/* Filters */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<div className="flex flex-col sm:flex-row gap-4">
								<Select value={propertyFilter} onValueChange={setPropertyFilter}>
			  <SelectTrigger className="w-48">
				<SelectValue placeholder="Select Property" />
			  </SelectTrigger>
			  <SelectContent>
				<SelectItem value="all">All Properties</SelectItem>
				{properties.map((property) => (
				  <SelectItem key={property.id} value={property.name}>
					{property.name}
				  </SelectItem>
				))}
			  </SelectContent>
			</Select>

						<Select value={filterStatus} onValueChange={setFilterStatus}>
							<SelectTrigger className="w-48">
								<SelectValue placeholder="Tenant Status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Status</SelectItem>
								<SelectItem value="active">Active</SelectItem>
								<SelectItem value="expiring">Expiring Soon</SelectItem>
								<SelectItem value="expired">Expired</SelectItem>
							</SelectContent>
						</Select>

						<DatePickerWithRange
							date={dateRange}
							setDate={setDateRange}
							placeholder="Select date range"
						/>
					</div>
				</div>

				   {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300" style={{ animationFillMode: "forwards" }}>
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
    <div className="space-y-3">
  <p className="text-sm font-semibold text-gray-600">Active Leases</p>
  <p className="text-3xl font-bold text-gray-900">{activeLeasesCount}</p>
</div>


                  <div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <FileText className="h-8 w-8 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450" style={{ animationFillMode: "forwards" }}>
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-yellow-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">Expiring Soon</p>
                    <p className="text-3xl font-bold text-gray-900">{expiringLeases}</p>
                  </div>
                  <div className="p-4 rounded-3xl bg-yellow-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Clock className="h-8 w-8 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600" style={{ animationFillMode: "forwards" }}>
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">Monthly Revenue</p>
                    <p className="text-3xl font-bold text-gray-900">{} 0 ETB</p>
                  </div>
                  <div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Building className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Lease Expiry Timeline */}
					<div
	className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1050"
	style={{ animationFillMode: "forwards" }}
>
	<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
		<CardHeader>
			<CardTitle className="flex items-center space-x-2">
				{expiryTimeline.some(p => p.count > 0) ? (
					<Bell className="h-5 w-5 text-yellow-500" />
				) : (
					<Calendar className="h-5 w-5 text-emerald-600" />
				)}
				<span>Lease Expiry Timeline</span>
			</CardTitle>
			<CardDescription>
				Upcoming lease expirations and renewal opportunities
			</CardDescription>
		</CardHeader>

		<CardContent>
			<div className="space-y-4">
  {expiryTimeline.map((period, index) => (
    <div
      key={index}
      className={`relative rounded-xl border p-5 shadow-sm transition-all duration-300 group
        ${period.count > 0
          ? "border-yellow-300 bg-yellow-50 hover:bg-yellow-100"
          : "border-emerald-300 bg-emerald-50 hover:bg-emerald-100"
        }`}
    >
      {/* Left accent bar */}
      <div
        className={`absolute top-0 left-0 h-full w-1 rounded-l-xl ${
          period.count > 0 ? "bg-yellow-400" : "bg-emerald-400"
        }`}
      ></div>

      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{period.period}</h3>
          <p className="text-xs text-gray-600 mt-1">
            {period.count > 0
              ? `${period.count} lease${period.count > 1 ? "s" : ""} expiring soon`
              : "No leases expiring in this period"}
          </p>
        </div>
        <Badge
          className={`h-6 px-3 rounded-full font-medium text-xs mt-1
            ${period.count > 0
              ? "bg-yellow-200 text-yellow-800"
              : "bg-emerald-200 text-emerald-800"
            }`}
        >
          {period.count}
        </Badge>
      </div>

      {period.leases.length > 0 && (
        <div className="mt-4 space-y-2">
          {period.leases.map((lease, i) => (
            <div
              key={i}
              className="flex items-start gap-2 text-sm text-gray-700 hover:text-gray-900 transition"
            >
              <span className="mt-0.5 text-lg leading-none text-gray-400">•</span>
              <span>{lease}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  ))}
</div>

		</CardContent>
	</Card>
</div>

					{/* Renewal Rate Trends */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<TrendingUp className="h-5 w-5 text-blue-600" />
									<span>Renewal Rate Trends</span>
								</CardTitle>
								<CardDescription>
									Historical lease renewal performance
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{renewalHistory.map((item, index) => (
										<div key={index} className="space-y-2">
											<div className="flex items-center justify-between">
												<span className="text-sm font-medium">
													{item.month}
												</span>
												<div className="flex items-center space-x-2">
													<span className="text-sm text-gray-600">
														{item.renewed} renewed, {item.expired} expired
													</span>
													<Badge
														className={
															item.rate >= 80
																? "bg-emerald-100 text-emerald-800"
																: item.rate >= 60
																? "bg-yellow-100 text-yellow-800"
																: "bg-red-100 text-red-800"
														}
													>
														{item.rate}%
													</Badge>
												</div>
											</div>
											<Progress value={item.rate} className="h-2" />
										</div>
									))}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Detailed Lease Table */}
				    {/* Leases Table */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900" style={{ animationFillMode: "forwards" }}>
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Lease Records</CardTitle>
              <CardDescription>
                Complete list of all your rental leases and their current status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lease ID</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Property & Unit</TableHead>
                    <TableHead>Start Date</TableHead>
                    {/* <TableHead>End Date</TableHead> */}
                    <TableHead>Monthly Rent</TableHead>
					 <TableHead>Expiring Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeases.map((lease) => (
                    <TableRow key={lease.id} className="hover:bg-gray-50">
                      <TableCell>
                       LSE-ID:  <span className="font-mono text-sm font-medium">{lease.id}</span>
                      </TableCell>
                      <TableCell>
     <div className="flex items-center space-x-3">
  <Avatar>
    <AvatarImage src={lease.tenant?.profileImage} />
     <AvatarFallback>
    <UserIcon className="w-6 h-6 text-gray-400" />
  </AvatarFallback>
    <AvatarFallback />
  </Avatar>

  <div>
    <span className="font-medium">
      {`${lease.tenant?.firstname ?? ''} ${lease.tenant?.lastname ?? ''}`}
    </span>
    <br />
    <span className="text-xs text-gray-500">
      ID: {lease.tenant?.id ?? '?'}
    </span>
  </div>
</div>


                      </TableCell>
               <TableCell>
  <div className="text-sm space-y-1">
    <p>
      <span className="font-semibold text-gray-700"></span>{" "}
      <span className="text-gray-900 font-medium">
        {lease.property?.name ?? "N/A"}
      </span>{" "}
      <span className="text-sm text-gray-500">
        (ID: {lease.property?.id ?? "N/A"})
      </span>
    </p>
    <p>
      <span className="font-semibold text-gray-700">Unit:</span>{" "}
      <span className="text-xs text-gray-500">
     ID: {lease.unit !== null && typeof lease.unit === "object" ? lease.unit.id : lease.unit ?? "Standalone Home"}
      </span>
    </p>
  </div>
</TableCell>

                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm">{new Date(lease.startDate).toLocaleDateString()}</span>
                        </div>
                      </TableCell>
                      {/* <TableCell>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm">{new Date(lease.endDate).toLocaleDateString()}</span>
                        </div>
                      </TableCell> */}

<TableCell>
  <span className="inline-block bg-emerald-50 text-emerald-700 font-semibold px-2 py-1 rounded-md text-sm">
    {(lease.unit?.monthlyRent ?? 0).toLocaleString()} ETB
  </span>
</TableCell>

	<TableCell>
  <div className="flex flex-col space-y-1">
    <span className="font-medium text-gray-800">
      {format(new Date(lease.endDate), "dd/MM/yyyy")}
    </span>
    {(() => {
      const days = Math.ceil(
        (new Date(lease.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      const isExpired = days < 0;

      return (
        <span
          className={`inline-block w-fit px-2 py-0.5 rounded-md text-xs font-semibold ${
            isExpired
              ? "bg-gray-100 text-gray-500"
              : "bg-red-100 text-yellow-600"
          }`}
        >
          {isExpired
            ? `${Math.abs(days)} day${Math.abs(days) !== 1 ? "s" : ""} ago`
            : `${days} day${days !== 1 ? "s" : ""} left`}
        </span>
      );
    })()}
  </div>
</TableCell>

                      <TableCell>
<Badge className={getStatusColor(lease.status ?? "active")}>
  {getStatusLabel(lease.status ?? "active")}
</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* <Button variant="ghost" size="sm" asChild>
                            <Link href={`/dashboard/owner/leases/${lease.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button> */}
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
			</div>
		</DashboardLayout>
	);
}
