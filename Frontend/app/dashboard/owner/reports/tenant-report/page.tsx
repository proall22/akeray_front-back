"use client";

import { useState, useEffect } from "react";
import {
	Users,
	Download,
	Calendar,
	TrendingUp,
	User,
	ArrowLeft,
	MapPin,
	Phone,
	Building,
	Mail,DollarSign,
	ArrowUpRight,
  ArrowDownRight,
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
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import DashboardLayout from "@/components/dashboard-layout";
import { useParams } from "next/navigation";
import Link from "next/link";
import api from "../../../../../lib/api";

interface Payment {
  id: string;
  tenant: { id: number; name?: string; profileImage?:string } | string;
  tenantId: number;
  amount: number;
  endDate: string;
  lease?: Lease;
  paidDate: string | null;
  status: "paid" | "pending" | "overdue" | "partial" | string;
  paymentMethod: string | null;
  avatar?: string;
}

 interface Lease {
  id: number;
  tenant: { id: string; profileImage?: string; firstname?: string; lastname?: string };
  property: { id: number; name: string };
  unit: { id: number; name: string };
  propertyId: number;
  unitId: number;
  startDate: string;
  endDate: string;
  rentAmount: number;
  monthlyRent?: number;
}
interface Stats {
  propertiesCount: number;
  myproPertiesCount:number
  totalRevenue: number;
  occupancyRate: number;
  activeTenants: number;
}

type ActivityStatus = "success" | "warning" | "info" | "pending";

interface Activity {
  id: number;
  type: string;
  message: string;
  time: string;
  status: ActivityStatus;
  amount?: string;
  cost?: string;
  action?: string;
  tenant?: string;
}
interface Property {
  id: string;
  name: string;
  units: Unit[];
  totalUnits: number;
  myproPertiesCount: number;
} 

interface PropertyPerformance {
   property: string;
  revenue: number;
  totalUnits: number;
  occupancy: number;
 units?: Unit[];
 pricePerUnit: number;
  trend: "up" | "down" | "stable";
}

interface DashboardStats {
  totalProperties: number;
  totalRevenue: number;
  occupancyRate: number;
  activeTenants: number;
}

interface Tenant {
  id: string;
  name: string;
 profileImage: string;
  property: string;
  unit: string;
  phone?: string;   
  email?: string;
  paymentHistory: string;
  daysAsTenat: number;
  monthlyRent: number;
  status: string;
  count:number;
  lease?: {
    startDate: string;
    endDate: string;
  };
}

interface Unit {
  id: string;
  monthlyRent: number;
   status: "occupied" | "vaccunt"
  
}

export default function OwnerDashboard() {
const [dateRange, setDateRange] = useState<any>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
    const [tenants, setTenants] = useState<Tenant[]>([]);
	const [searchTerm, setSearchTerm] = useState('');
  const [paidTenantCount, setPaidTenantCount] = useState(0);
   const [properties, setProperties] = useState<Property[]>([]);
  const [tenantCount, setTenantCount] = useState(0);
  const [paidTenantIds, setPaidTenantIds] = useState<Set<number>>(new Set());
  const [stats, setStats] = useState<Stats>({
    propertiesCount: 0,
	myproPertiesCount:0,
    totalRevenue: 0,
    occupancyRate: 0,
    activeTenants: 0,
  });

  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all"); 
  const [propertyPerformance, setPropertyPerformance] = useState<PropertyPerformance[]>([]);
  const params = useParams();
  const ownerId = params.ownerId;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  

useEffect(() => {
  async function fetchData() {
    setLoading(true);
    setError(null);

    try {
      const [
        statsResp,
        propertiesResp,
        activitiesResp,
        performanceResp,
        tenantCountResp,
        paymentsResp,
      ] = await Promise.all([
        api.get<DashboardStats>("/owner/properties/stats"),
        api.get<Property[]>("/owner/properties"),
        api.get<Activity[]>("/owner/activities"),
        api.get<PropertyPerformance[]>("/owner/property-performance"),
        api.get<Tenant>("/owner/tenants/count"),
        api.get<Payment[]>("/owner/payments"),
      ]);

      console.log("Stats:", statsResp.data);
      console.log("Properties:", propertiesResp.data);
      console.log("Tenant Count:", tenantCountResp.data);
      console.log("Payments:", paymentsResp.data);

      setStats({
        propertiesCount: statsResp.data.totalProperties || 0,
        myproPertiesCount: statsResp.data.totalProperties || 0,
        totalRevenue: statsResp.data.totalRevenue || 0,
        occupancyRate: statsResp.data.occupancyRate || 0,
        activeTenants: statsResp.data.activeTenants || 0,
      });

      setProperties(propertiesResp.data);
      setRecentActivities(activitiesResp.data);
      setPropertyPerformance(performanceResp.data);
      setTenantCount(tenantCountResp.data.count || 0);

      const paymentsData: Payment[] = paymentsResp.data || [];
      setPayments(paymentsData);

const paidTenantIds = new Set(
  paymentsData
    .filter(p => p.status?.toLowerCase() === "paid")
    .map(p => 
      p.tenantId ??
      (typeof p.tenant === 'object' ? p.tenant.id : undefined) ??
      p.lease?.tenant?.id
    )
   .filter((id): id is number => !!id)
);


console.log("Unique paid tenant IDs:", Array.from(paidTenantIds));
setPaidTenantCount(paidTenantIds.size);

    } catch (err: any) {
      console.error("Failed to fetch dashboard data:", err);
      setError(err.response?.data?.message || err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  fetchData();
}, []);

  const filteredPayments = payments.filter((payment) => {
    // Get tenant name from payment.tenant if it's a string or has a name property
    let tenantName = '';
  
    if (typeof payment.tenant === 'string') {
      tenantName = payment.tenant;
    } else if (payment.tenant && 'name' in payment.tenant && payment.tenant.name) {
      tenantName = payment.tenant.name;
    } else if (payment.lease?.tenant) {
      // fallback to lease tenant's firstname + lastname if available
      const first = payment.lease.tenant.firstname ?? '';
      const last = payment.lease.tenant.lastname ?? '';
      tenantName = `${first} ${last}`.trim();
    }
  
    const propertyName = payment.lease?.property?.name ?? '';
  
    const lowerSearchTerm = searchTerm.toLowerCase();
    const lowerTenantName = tenantName.toLowerCase();
    const lowerPropertyName = propertyName.toLowerCase();
    const lowerPaymentId = (payment.id ?? '').toLowerCase();
  
    const matchesSearch =
      lowerTenantName.includes(lowerSearchTerm) ||
      lowerPropertyName.includes(lowerSearchTerm) ||
      lowerPaymentId.includes(lowerSearchTerm);
  
    const matchesStatus = filterStatus === 'all' || payment.status === filterStatus;
  
    return matchesSearch && matchesStatus;
  });
 

const totalMonthlyRent = propertyPerformance.reduce((sum, p) => {
  const propertyRent = p.units?.reduce((unitSum, unit) => unitSum + unit.monthlyRent, 0) || 0;
  return sum + propertyRent;
}, 0);

const totalUnits = propertyPerformance.reduce((sum, p) => sum + p.totalUnits, 0);


const totalPricePerUnit = propertyPerformance.reduce(
  (sum, p) => sum + p.totalUnits * p.pricePerUnit,
  0
);

const totalRevenue = totalMonthlyRent - totalPricePerUnit;
const revenuePercentage = (totalRevenue / 100000).toFixed(2);

const averageOccupancy = propertyPerformance.length
    ? Math.round(propertyPerformance.reduce((sum, p) => sum + p.occupancy, 0) / propertyPerformance.length)
    : 0;

	const safeOccupancy = averageOccupancy > 100
  ? (averageOccupancy / 100000000).toFixed(3)
  : averageOccupancy.toFixed(1);

  const calculateLeaseDurationInMonths = (startDate: string, endDate: string): number => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const yearsDiff = end.getFullYear() - start.getFullYear();
  const monthsDiff = end.getMonth() - start.getMonth();

  return yearsDiff * 12 + monthsDiff;
};

const calculatePaymentHistory = (startDate: string, endDate: string): string => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const yearsDiff = end.getFullYear() - start.getFullYear();
  const monthsDiff = end.getMonth() - start.getMonth();
  const totalMonths = yearsDiff * 12 + monthsDiff;

  if (totalMonths > 12) return "Excellent";
  if (totalMonths >= 6) return "Good";
  if (totalMonths > 0) return "Fair";
  return "Unknown";
};

  const calculateDaysAsTenant = (startDate: string) => {
  const start = new Date(startDate);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const filteredTenants: Tenant[] = payments
  .filter((payment) => !!payment.lease?.tenant) 
  .reduce<Tenant[]>((acc, payment) => {
    const lease = payment.lease!;
    const tenant = lease.tenant as {
      profileImage: string;
      id: string;
      avatar?: string;
      firstname?: string;
      lastname?: string;
      phone?: string;
      email?: string;
	  unit?:number;
    };

    // Unique key to avoid duplicates
    const key = `${tenant.id}-${lease.property?.id ?? "noprop"}-${lease.unit?.id ?? "nounit"}`;

    // Skip if already added
    if (acc.some((t) => t.id === key)) return acc;

    const fullName = `${tenant.firstname ?? ""} ${tenant.lastname ?? ""}`.trim();

    // Use phone/email from tenant if available, fallback to payment or default "N/A"
    const phone = tenant.phone ?? (payment as any).phone ?? "N/A";
    const email = tenant.email ?? (payment as any).email ?? "N/A";

    acc.push({
      id: key,
      name: fullName || "Unknown",
      profileImage: tenant.profileImage || "",
      property: lease.property?.name || "N/A",
      unit: lease.unit?.id?.toString() || "N/A",
      phone,
      email,
     paymentHistory: calculatePaymentHistory(lease.startDate, lease.endDate),
      daysAsTenat: calculateDaysAsTenant(lease.startDate),
      monthlyRent: lease.rentAmount || 0,
      status: payment.status || "unknown",
      count: paidTenantIds.size,  // Make sure this variable is in scope and defined as Set
      lease: {
        startDate: lease.startDate,
        endDate: lease.endDate,
      },
    });

    return acc;
  }, []);

const statsCards = [
  {
    title: "My Properties",
    value: stats.myproPertiesCount,
    change: `+${stats.myproPertiesCount} this month`,
    changeType: "positive",
    icon: Building,
    color: "text-emerald-600",
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-200",
    href: `/dashboard/owner/properties`, 
  },
	{
      title: "Total Revenue",
     value: `${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ETB`, 
      change: `${revenuePercentage}% this month`,
      icon: DollarSign,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
      href: `/dashboard/owner/reports`,
    },
    {
      title: "Occupancy Rate",
      value: `${averageOccupancy}%`,
      change: `${safeOccupancy}% this month`,
      icon: TrendingUp,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      href: `/dashboard/owner/reports`,
    },
	{
	  title: "Active Tenants",
	  value: paidTenantCount,
	  change: `+${paidTenantCount} this month`,
	  changeType: "positive",
	  icon: Users,
	  color: "text-orange-600",
	  bgColor: "bg-orange-50",
	  borderColor: "border-orange-200",
	  href: `/dashboard/owner/payments`, 
	},
  ];

  const getStatusColor = (status: string) => {
		switch (status) {
			case "active":
				return "bg-emerald-100 text-emerald-800";
			case "expiring":
				return "bg-yellow-100 text-yellow-800";
			case "expired":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getPaymentHistoryColor = (history: string) => {
		switch (history) {
			case "Excellent":
				return "bg-emerald-100 text-emerald-800";
			case "Good":
				return "bg-blue-100 text-blue-800";
			case "Fair":
				return "bg-yellow-100 text-yellow-800";
			case "Poor":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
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
								Tenant Report
							</h1>
							<p className="text-lg text-gray-600">
								Comprehensive analysis of your tenant portfolio
							</p>
							<p className="text-sm text-gray-500">
								Track tenant relationships, lease status, and occupancy metrics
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

				{/* Summary Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Tenants
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{paidTenantCount}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Users className="h-8 w-8 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Active Tenants
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{paidTenantCount}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<User className="h-8 w-8 text-emerald-600" />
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
											Avg Stay
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{averageOccupancy} mo
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Calendar className="h-8 w-8 text-purple-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-orange-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Monthly Revenue
										</p>
										<p className="text-3xl font-bold text-gray-900">
											  {totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ETB
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-orange-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<TrendingUp className="h-8 w-8 text-orange-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Occupancy by Property */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1050"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<TrendingUp className="h-5 w-5 text-emerald-600" />
									<span>Occupancy by Property</span>
								</CardTitle>
								<CardDescription>
									Current occupancy rates across properties
								</CardDescription>
							</CardHeader>
						  <CardContent>
									   {propertyPerformance.map((property, index) => {
const matchedProperty = properties.find(p => p.name === property.property);
  
  if (!matchedProperty) {
    console.warn(`No matching property for ${property.property}`);
    return null;
  }
  
  if (!Array.isArray(matchedProperty.units)) {
    console.warn(`No units array for property ${matchedProperty.name}`);
    return null;
  }

  const occupiedUnits = matchedProperty.units.filter(u => u.status?.toLowerCase() === "occupied").length;
  const occupancyPercent = Math.round((occupiedUnits / matchedProperty.totalUnits) * 100);
  return (
    <div key={index} className="space-y-3">
      <div className="flex items-center justify-between">
		
        <div className="flex items-center space-x-3">
          <MapPin className="h-4 w-4 text-gray-400" />
          <span className="text-sm font-semibold text-gray-900">
            {property.property}
            <p className="text-xs text-gray-500">
              {occupiedUnits} / {matchedProperty?.totalUnits || 0} Units
            </p>
          </span>
          {property.trend === "up" && <ArrowUpRight className="h-4 w-4 text-emerald-500" />}
          {property.trend === "down" && <ArrowDownRight className="h-4 w-4 text-red-500" />}
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-600 font-medium">
            {(property.revenue ?? 0).toLocaleString()} ETB
          </span>
          <Badge
            className={
              occupancyPercent >= 80
                ? "bg-emerald-100 text-emerald-800"
                : occupancyPercent >= 70
                ? "bg-yellow-100 text-yellow-800"
                : "bg-red-100 text-red-800"
            }
          >
            {occupancyPercent}%
          </Badge>
        </div>
      </div>
      <Progress
        value={occupancyPercent}
        className="h-3 bg-gray-200"
        style={{ animationDelay: `${index * 200 + 1400}ms` }}
      />
    </div>
  );
})}
								  </CardContent> 
						</Card>
					</div>

					{/* Tenant Performance */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Users className="h-5 w-5 text-blue-600" />
									<span>Tenant Performance</span>
								</CardTitle>
								<CardDescription>
									Payment history and tenant ratings
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{filteredTenants.slice(0, 4).map((tenant, index) => (
										<div
											key={tenant.id}
											className="flex items-center space-x-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
										>
											<Avatar className="h-12 w-12">
												<AvatarImage src={tenant.profileImage} />
												<AvatarFallback>
													{tenant.name
														.split(" ")
														.map((n) => n[0])
														.join("")}
												</AvatarFallback>
											</Avatar>
											<div className="flex-1">
												<p className="font-medium text-gray-900">
													{tenant.name}
												</p>
												<p className="text-sm text-gray-500">
												{tenant.property} → Unit ID: {tenant.unit}
												</p>
												<div className="flex items-center space-x-2 mt-1">
													<Badge className={getPaymentHistoryColor(tenant.paymentHistory)}>
  {tenant.paymentHistory}
</Badge>

<span className="text-xs text-gray-500">
  {tenant.lease?.startDate && tenant.lease?.endDate
    ? `${calculateLeaseDurationInMonths(tenant.lease.startDate, tenant.lease.endDate)} months`
    : "N/A"}
</span>



												</div>
											</div>
											<div className="text-right">
												<p className="font-semibold text-emerald-600">
													{tenant.monthlyRent.toLocaleString()} ETB
												</p>
												<p className="text-xs text-gray-500">monthly</p>
											</div>
										</div>
									))}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Detailed Tenant Table */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1350"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle>Detailed Tenant Information</CardTitle>
							<CardDescription>
								Complete tenant records and contact information
							</CardDescription>
						</CardHeader>
						  <CardContent>
          {filteredTenants.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">No tenant records found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Property & Unit</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Lease Period</TableHead>
                  <TableHead>Monthly Rent</TableHead>
                  <TableHead>Payment History</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredTenants.map((tenant) => (
                  <TableRow key={tenant.id} className="hover:bg-gray-50">
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={tenant.profileImage} />
                          <AvatarFallback>
                            {tenant.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-gray-900">{tenant.name}</p>
                          <p className="text-xs text-gray-500">
                            {Math.round(tenant.daysAsTenat / 30)} months as tenant
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="font-medium text-sm">{tenant.property}</p>
                          <p className="text-xs text-gray-500">Unit ID: {tenant.unit}</p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <Phone className="h-3 w-3 text-gray-400" />
                          <span className="text-xs">{tenant.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Mail className="h-3 w-3 text-gray-400" />
                          <span className="text-xs">{tenant.email}</span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm">
                        <p className="font-medium">{tenant.lease?.startDate || "-"}</p>
                        <p className="text-gray-500">to {tenant.lease?.endDate || "-"}</p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="font-semibold text-emerald-600">
                        {tenant.monthlyRent.toLocaleString()} ETB
                      </span>
                    </TableCell>

                    <TableCell>
                      <Badge className={getPaymentHistoryColor(tenant.paymentHistory)}>
                        {tenant.paymentHistory}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <Badge className={getStatusColor(tenant.status)}>
                        {tenant.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
					</Card>
				</div>
			</div>
		</DashboardLayout>
	);
}
