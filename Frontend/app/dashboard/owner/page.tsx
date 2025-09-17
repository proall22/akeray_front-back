"use client";

import React, { useState, useEffect } from "react";
import {
  Building,
  DollarSign,
  TrendingUp,
  Users,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";


import {
  AlertCircle,
  CheckCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  MapPin,
  FileText,
} from "lucide-react";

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

interface TenantCountResponse {
  count: number;
}

interface Property {
  id: number;
  totalUnits:number
  units: Unit[];
  name: string;
  myproPertiesCount: number;

}
interface Lease {
  tenantId?: number;
  tenant?: {
    id: number;
  };
}

interface Unit {
  id: string;
  monthlyRent: number;
   status: "occupied" | "vaccunt"
  
}

interface Payment {
  tenant: { id: number };
  tenantId?: number;
  lease:Lease;
  status: "paid" | "pending" | "overdue" | "partial" | string;
}

export default function OwnerDashboard() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paidTenantCount, setPaidTenantCount] = useState(0);
  const [tenantCount, setTenantCount] = useState(0);
  const [stats, setStats] = useState<Stats>({
    propertiesCount: 0,
	myproPertiesCount:0,
    totalRevenue: 0,
    occupancyRate: 0,
    activeTenants: 0,
  });
  const [properties, setProperties] = useState<Property[]>([]);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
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
        api.get<TenantCountResponse>("/owner/tenants/count"),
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
    .map(p => p.tenantId ?? p.tenant?.id ?? p.lease?.tenantId ?? p.lease?.tenant?.id)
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

let totalUnits = 0;
let totalOccupiedUnits = 0;

properties.forEach((property) => {
  totalUnits += property.totalUnits || 0;
  if (Array.isArray(property.units)) {
    totalOccupiedUnits += property.units.filter(
      (u) => u.status.toLowerCase() === "occupied"
    ).length;
  }
});
const occupancyPercent =
  totalUnits > 0 ? Math.round((totalOccupiedUnits / totalUnits) * 100) : 0;


  const totalMonthlyRent = propertyPerformance.reduce((sum, p) => {
    const propertyRent = p.units?.reduce((unitSum, unit) => unitSum + unit.monthlyRent, 0) || 0;
    return sum + propertyRent;
  }, 0);

const totalPricePerUnit = propertyPerformance.reduce(
  (sum, p) => sum + p.totalUnits * p.pricePerUnit,
  0
);

const totalRevenue = totalMonthlyRent - totalPricePerUnit;
const revenuePercentage = (totalRevenue / 100000).toFixed(2);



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
  value: `${totalRevenue.toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} ETB`,
  change: `${revenuePercentage}% this month`,
  changeType: totalRevenue < 0 ? "negative" : "positive", 
  icon: DollarSign,
  color: "text-purple-600",
  bgColor: "bg-purple-50",
  borderColor: "border-purple-200",
  href: `/dashboard/owner/reports`,
},

    {
      title: "Occupancy Rate",
      value: `${occupancyPercent}%`,
      change: `${occupancyPercent}% this month`,
      icon: TrendingUp,
	 changeType: "positive",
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
 
	return (
		<DashboardLayout
		>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Property Owner Dashboard
							</h1>
							<p className="text-lg text-gray-600">
								Welcome back, Here's your property portfolio overview.
							</p>
							<p className="text-sm text-gray-500">
								Track your investments and maximize your rental income.
							</p>
						</div>
						<div className="flex flex-col sm:flex-row gap-3">
							<Button
								asChild
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
							>
								<Link href={ `/dashboard/owner/properties/new`}>
  <Plus className="h-4 w-4 mr-2" />
  Add Property
</Link>


							</Button>
							<Button
								variant="outline"
								asChild
								className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
							>
								<Link href="/dashboard/owner/reports">
									<FileText className="h-4 w-4 mr-2" />
									View Reports
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
					{statsCards.map((stat, index) => (
						<div
							key={index}
							className="animate-in fade-in slide-in-from-bottom-4 duration-700"
							style={{
								animationDelay: `${index * 100 + 200}ms`,
								animationFillMode: "forwards",
							}}
						>
							<Card
								className={`hover:shadow-xl transition-all duration-500 border-l-4 ${stat.borderColor} group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm`}
							>
								<Link href={stat.href}>
									<CardContent className="p-6">
										<div className="flex items-center justify-between">
											<div className="space-y-3">
												<p className="text-sm font-semibold text-gray-600">
													{stat.title}
												</p>
												<p className="text-3xl font-bold text-gray-900">
													{stat.value}
												</p>
												<div className="flex items-center space-x-2">
													{stat.changeType === "positive" ? (
														<ArrowUpRight className="h-4 w-4 text-emerald-500" />
													) : (
														<ArrowDownRight className="h-4 w-4 text-red-500" />
													)}
													<p
														className={`text-sm font-medium ${
															stat.changeType === "positive"
																? "text-emerald-600"
																: "text-red-600"
														}`}
													>
														{stat.change}
													</p>
												</div>
											</div>
											<div
												className={`p-4 rounded-3xl ${stat.bgColor} group-hover:scale-125 transition-transform duration-500 shadow-lg`}
											>
												<stat.icon className={`h-8 w-8 ${stat.color}`} />
											</div>
										</div>
									</CardContent>
								</Link>
							</Card>
						</div>
					))}
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Recent Activities */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1000"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader className="pb-4">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="flex items-center space-x-3 text-xl">
											<Clock className="h-6 w-6 text-emerald-600" />
											<span>Recent Activities</span>
										</CardTitle>
										<CardDescription className="mt-2">
											Latest updates from your properties
										</CardDescription>
									</div>
									<Button
										variant="outline"
										size="sm"
										asChild
										className="hover:bg-emerald-50 bg-transparent"
									>
										<Link href={`/dashboard/owner/notifications`}>View All</Link>
									</Button>
								</div>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{recentActivities.map((activity, index) => (
										<div
											key={activity.id}
											className="flex items-start space-x-4 p-4 rounded-2xl hover:bg-gradient-to-r hover:from-emerald-50 hover:to-blue-50 transition-all duration-300 border border-gray-100 group"
											style={{ animationDelay: `${index * 100 + 1200}ms` }}
										>
											<div className="flex-shrink-0 mt-1">
												{activity.status === "success" && (
													<CheckCircle className="h-6 w-6 text-emerald-500" />
												)}
												{activity.status === "pending" && (
													<Clock className="h-6 w-6 text-orange-500" />
												)}
												{activity.status === "warning" && (
													<AlertCircle className="h-6 w-6 text-red-500" />
												)}
											</div>
											<div className="flex-1 min-w-0">
												<p className="text-sm font-medium text-gray-900 mb-2 leading-relaxed">
													{activity.message}
												</p>
												<div className="flex items-center justify-between">
													<p className="text-xs text-gray-500">
														{activity.time}
													</p>
													{activity.amount && (
														<Badge className="bg-emerald-100 text-emerald-800 font-semibold">
															{activity.amount}
														</Badge>
													)}
													{activity.cost && (
														<Badge className="bg-orange-100 text-orange-800 font-semibold">
															{activity.cost}
														</Badge>
													)}
												</div>
											</div>
										</div>
									))}
								</div>
							</CardContent>
						</Card>
					</div>

					   {/* Property Performance */}
        <div
          className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
          style={{ animationFillMode: "forwards" }}
        >
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center space-x-3 text-xl">
                    <TrendingUp className="h-6 w-6 text-blue-600" />
                    <span>Property Performance</span>
                  </CardTitle>
                  <CardDescription className="mt-2">
                    Revenue and occupancy by property
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="hover:bg-blue-50 bg-transparent"
                >
                  <Link href={`/dashboard/owner/properties`}>View Properties</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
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



              </div>
            </CardContent>
          </Card>
        </div>
				</div>

				{/* Quick Actions */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1600"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="text-xl">Quick Actions</CardTitle>
							<CardDescription>
								Manage your properties efficiently
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
								{[
									{
										href: `/dashboard/owner/properties/new`,
										icon: Building,
										label: "Add Property",
										color: "text-emerald-600",
										bg: "bg-emerald-50",
										border: "border-emerald-200",
									},
									{
										href: `/dashboard/owner/leases`,
										icon: FileText,
										label: "Manage Leases",
										color: "text-blue-600",
										bg: "bg-blue-50",
										border: "border-blue-200",
									},
									{
										href: `/dashboard/owner/payments`,
										icon: DollarSign,
										label: "View Payments",
										color: "text-purple-600",
										bg: "bg-purple-50",
										border: "border-purple-200",
									},
									{
										href: `/dashboard/owner/reports`,
										icon: TrendingUp,
										label: "Generate Report",
										color: "text-orange-600",
										bg: "bg-orange-50",
										border: "border-orange-200",
									},
								].map((action, index) => (
									<Button
										key={index}
										variant="outline"
										asChild
										className={`h-28 flex-col space-y-3 ${action.border} hover:shadow-lg transition-all duration-500 group bg-transparent hover:scale-105`}
									>
										<Link href={action.href}>
											<div
												className={`p-3 rounded-2xl ${action.bg} group-hover:scale-125 transition-transform duration-500 shadow-md`}
											>
												<action.icon className={`h-6 w-6 ${action.color}`} />
											</div>
											<span className="text-sm font-semibold text-center leading-tight">
												{action.label}
											</span>
										</Link>
									</Button>
								))}
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</DashboardLayout>
	);
}
