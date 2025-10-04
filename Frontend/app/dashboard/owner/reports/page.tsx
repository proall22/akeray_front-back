"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  Download,
  Calendar,
  Building,
  TrendingUp,
  DollarSign,
  Users,
  FileText,ArrowUpRight,
  ArrowDownRight,
  Plus,
  MapPin,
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";
interface Payment {
  id: string;
  tenant: { id: number; name?: string } | string;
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
  tenant: { id: string; avatar?: string; firstname?: string; lastname?: string };
  property: { id: number; name: string };
  unit: { id: number; name: string };
  propertyId: number;
  unitId: number;
  startDate: string;
  endDate: string;
  rentAmount: number;
  monthlyRent?: number;
}

interface Unit {
  id: string;
  monthlyRent: number;
   status: "occupied" | "vaccunt"
  
}
interface Property {
  id: string;
  name: string;
  units: Unit[];
  totalUnits: number;
}

interface RevenueItem {
  month: string;
  revenue: number;
  target: number;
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
export default function OwnerReportsPage() {
   const [dateRange, setDateRange] = useState<any>(null);
  const [reportType, setReportType] = useState("revenue");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [properties, setProperties] = useState<Property[]>([]);
 const [payments, setPayments] = useState<Payment[]>([]);
      const [leases, setLeases] = useState<Lease[]>([])
 
  const [revenueData, setRevenueData] = useState<RevenueItem[]>([]);
  const [propertyPerformance, setPropertyPerformance] = useState<PropertyPerformance[]>([]);
  	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

function getMonthRange(offset: number = 0) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + offset;
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  return { start, end };
}

const [currentRevenue, setCurrentRevenue] = useState(0);
const [lastMonthRevenue, setLastMonthRevenue] = useState(0);
 useEffect(() => {
  async function loadProperties() {
    try {
      const response = await api.get<Property[]>("/owner/properties");
      setProperties(response.data);
    } catch (error) {
      console.error("Failed to load properties", error);
    }
  }

  loadProperties();
}, []);


    useEffect(() => {
      const fetchPayments = async () => {
        try {
          setLoading(true);
          const token = localStorage.getItem('accessToken');
          if (!token) throw new Error('No access token found');
  
          const response = await api.get<Payment[]>('/owner/payments', {
            headers: { Authorization: `Bearer ${token}` },
          });
          setPayments(response.data || []);
          setError(null);
        } catch (err: any) {
          setError('Failed to fetch payments.');
          console.error(err);
          setPayments([]);
        } finally {
          setLoading(false);
        }
      };
  
      fetchPayments();
    }, []);
  
    useEffect(() => {
      const fetchLeases = async () => {
        try {
          setLoading(true);
          const token = localStorage.getItem('accessToken');
          if (!token) throw new Error('No access token found');
  
          const response = await api.get<Lease[]>('owner/leases', {
            headers: { Authorization: `Bearer ${token}` },
          });
          setLeases(response.data || []);
          setError(null);
        } catch (err: any) {
          setError(err.response?.data?.message || 'Failed to fetch leases');
          console.error(err);
          setLeases([]);
        } finally {
          setLoading(false);
        }
      };
  
      fetchLeases();
    }, []);
// For total occupancy across all properties
let totalOccupiedUnits = 0;
let totalAvailableUnits = 0;

// Fix: iterate all properties, not just the first one
properties.forEach((property) => {
  const units = Array.isArray(property.units) ? property.units : [];

  // Handle standalone property (no units)
  if (units.length === 0 && property.totalUnits === 1) {
    totalOccupiedUnits += 1;
    totalAvailableUnits += 1;
  } else {
    const occupied = units.filter((u) => u.status?.toLowerCase() === "occupied").length;
    totalOccupiedUnits += occupied;
    totalAvailableUnits += property.totalUnits;
  }
});

const occupancyPercent = totalAvailableUnits > 0
  ? Math.round((totalOccupiedUnits / totalAvailableUnits) * 100)
  : 0;

// Total monthly rent across all properties (only if `units` are available)
const totalMonthlyRent = propertyPerformance.reduce((sum, p) => {
  const propertyRent = p.units?.reduce((unitSum, unit) => unitSum + unit.monthlyRent, 0) || 0;
  return sum + propertyRent;
}, 0);

// Sum of pricePerUnit * totalUnits
const totalPricePerUnit = propertyPerformance.reduce(
  (sum, p) => sum + p.totalUnits * p.pricePerUnit,
  0
);

// Revenue calculation and conversion
const totalRevenue = totalMonthlyRent - totalPricePerUnit;
const revenuePercentage = (totalRevenue / 100000).toFixed(2);


  const filteredPayments = payments.filter((payment) => {
    let tenantName = '';
  
    if (typeof payment.tenant === 'string') {
      tenantName = payment.tenant;
    } else if (payment.tenant && 'name' in payment.tenant && payment.tenant.name) {
      tenantName = payment.tenant.name;
    } else if (payment.lease?.tenant) {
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

  useEffect(() => {
    async function fetchPerformance() {
      try {
        const resp = await api.get<PropertyPerformance[]>("/owner/property-performance");
        setPropertyPerformance(resp.data);
        setError(null);
      } catch (err: any) {
        console.error(err);
        setError("Failed to load property performance.");
      }
    }
    fetchPerformance();
  }, []);

 useEffect(() => {
  async function fetchRevenue() {
    const { start: currStart, end: currEnd } = getMonthRange(0);
    const { start: lastStart, end: lastEnd } = getMonthRange(-1);

    try {
      const [currRes, lastRes] = await Promise.all([
        api.get("/owner/property-performance", {
          params: {
            startDate: currStart.toISOString(),
            endDate: currEnd.toISOString(),
          },
        }),
        api.get("/owner/property-performance", {
          params: {
            startDate: lastStart.toISOString(),
            endDate: lastEnd.toISOString(),
          },
        }),
      ]);

      const currentPerformance = currRes.data as PropertyPerformance[];
      const lastPerformance = lastRes.data as PropertyPerformance[];

      const currentTotal = currentPerformance.reduce((sum, p) => sum + p.revenue, 0);
      const lastTotal = lastPerformance.reduce((sum, p) => sum + p.revenue, 0);

      setCurrentRevenue(currentTotal);
      setLastMonthRevenue(lastTotal);
    } catch (err) {
      console.error("Failed to fetch revenue data", err);
    }
  }

  fetchRevenue();
}, []);

const totalUnits = propertyPerformance.reduce((sum, p) => sum + p.totalUnits, 0);

const averageOccupancy = propertyPerformance.length
    ? Math.round(propertyPerformance.reduce((sum, p) => sum + p.occupancy, 0) / propertyPerformance.length)
    : 0;

const growthRate = lastMonthRevenue > 0
  ? ((currentRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
  : currentRevenue > 0
    ? 100 
    : 0; 

const formattedGrowth = `${growthRate >= 0 ? "+" : ""}${growthRate.toFixed(1)}%`;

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
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Reports & Analytics
							</h1>
							<p className="text-lg text-gray-600">
								Comprehensive insights into your property portfolio performance
							</p>
							<p className="text-sm text-gray-500">
								Track revenue, occupancy, and financial metrics across all
								properties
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
						<Select value={reportType} onValueChange={setReportType}>
							<SelectTrigger className="w-48">
								<SelectValue placeholder="Report Type" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="revenue">Revenue Report</SelectItem>
								<SelectItem value="occupancy">Occupancy Report</SelectItem>
								<SelectItem value="maintenance">Maintenance Report</SelectItem>
								<SelectItem value="payments">Payment Report</SelectItem>
							</SelectContent>
						</Select>

					<Select value={propertyFilter} onValueChange={setPropertyFilter}>
  <SelectTrigger className="w-48">
    <SelectValue placeholder="Select Property" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="all">All Properties</SelectItem>
    {properties.map((property) => (
      <SelectItem key={property.id} value={property.id}>
        {property.name}
      </SelectItem>
    ))}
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
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Revenue
										</p>
                    <p className="text-3xl font-bold text-gray-900">
         {totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ETB
                    </p>

									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<DollarSign className="h-8 w-8 text-emerald-600" />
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
											Avg Occupancy
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{occupancyPercent}%
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Building className="h-8 w-8 text-blue-600" />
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
											Total Units
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{totalUnits}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Users className="h-8 w-8 text-purple-600" />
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
											Growth Rate
										</p>
										<p className="text-3xl font-bold text-gray-900">{formattedGrowth }</p>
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
					{/* Revenue Chart */}
		
<div
  className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1050"
  style={{ animationFillMode: "forwards" }}
>
  <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
    <CardHeader>
      <CardTitle className="flex items-center space-x-2">
        <BarChart3 className="h-5 w-5 text-emerald-600" />
        <span>Monthly Revenue Analysis</span>
      </CardTitle>
      <CardDescription>
        Revenue performance for the last 6 months
      </CardDescription>
    </CardHeader>
  <CardContent>
  <div className="space-y-4">
   {propertyPerformance.length > 0 ? (
      propertyPerformance.map((item, index) => {
        const target = totalPricePerUnit; 
        const relatedLease = leases.find(lease => lease.property.name === item.property);

        return (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {relatedLease
                  ? new Date(relatedLease.startDate).toLocaleString('default', { month: 'long', year: 'numeric' })
                  : "No Lease Date"}
              </span>

              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">
                  {(item.revenue / 1000).toFixed(0)}K ETB
                </span>
                <Badge
                  className={
                    item.revenue >= target
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-red-100 text-red-800"
                  }
                >
                  {item.revenue >= target ? "Above" : "Below"} Target
                </Badge>
              </div>
            </div>
            <Progress
              value={Math.max(0, (item.revenue / target) * 100)}
              className="h-2"
              style={{
                backgroundColor:
                  item.revenue >= target
                    ? "var(--emerald-500)"
                    : "var(--red-500)",
              }}
            />
          </div>
        );
      })
    ) : (
      <p>No revenue data available.</p>
    )}

  </div>
</CardContent>

  </Card>
</div>


					{/* Property Performance */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						{/* Property Performance */}
        <Card className="...">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Building className="h-5 w-5 text-blue-600" />
              <span>Property Performance</span>
            </CardTitle>
            <CardDescription>Occupancy and revenue by property</CardDescription>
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

  let occupancyPercent = 0;
  let occupiedUnits = 0;

  if (matchedProperty.units.length === 0 && matchedProperty.totalUnits === 1) {
    occupancyPercent = 100;
    occupiedUnits = 1;
  } else {
    occupiedUnits = matchedProperty.units.filter(u => u.status?.toLowerCase() === "occupied").length;
    occupancyPercent = Math.round((occupiedUnits / matchedProperty.totalUnits) * 100);
  }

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
				</div>

				{/* Additional Reports */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1350"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle>Additional Reports</CardTitle>
							<CardDescription>
								Other available reports and analytics for your properties
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<Button
									variant="outline"
									className="h-20 flex-col space-y-2 bg-transparent border-blue-200 hover:bg-blue-50"
								>
									<Link
										href="/dashboard/owner/reports/payment-report"
										className="flex flex-col items-center space-y-2"
									>
										<FileText className="h-6 w-6 text-blue-600" />
										<span className="text-sm">Payment Report</span>
									</Link>
								</Button>
								<Button
									variant="outline"
									className="h-20 flex-col space-y-2 bg-transparent border-emerald-200 hover:bg-emerald-50"
								>
									<Link
										href="/dashboard/owner/reports/tenant-report"
										className="flex flex-col items-center space-y-2"
									>
										<Users className="h-6 w-6 text-emerald-600" />
										<span className="text-sm">Tenant Report</span>
									</Link>
								</Button>
								<Button
									variant="outline"
									className="h-20 flex-col space-y-2 bg-transparent border-purple-200 hover:bg-purple-50"
								>
									<Link
										href="/dashboard/owner/reports/lease-report"
										className="flex flex-col items-center space-y-2"
									>
										<Calendar className="h-6 w-6 text-purple-600" />
										<span className="text-sm">Lease Report</span>
									</Link>
								</Button>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</DashboardLayout>
	);
}
