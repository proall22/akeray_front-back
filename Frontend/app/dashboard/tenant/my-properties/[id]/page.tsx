"use client";

import React, { useState, useEffect } from "react";
import {
	Building,
	MapPin,
	Star,
	Users,
	User,
	DollarSign,
	ArrowLeft,
	Heart,
	Phone,
	Mail,
	Calendar,
	Wrench,
	FileText, Clock,
	  CheckCircle, 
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table" 
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";

import axios from "axios";
import {
	AlertDialog,
	AlertDialogTrigger,
	AlertDialogContent,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogCancel,
	AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";

import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api"; 
type OwnerType = "individual" | "company" | "other";

interface LocationType {
	city: string;
	state: string;
	country: string;
}

interface Property {
	id: string;
	name: string;
	address: string;
	totalUnits: number;
	occupiedUnits: number;
	monthlyRevenue: number;
	monthlyRent: number;
	description: string;
	pricePerUnit: number;
	bedrooms?: number;
	bathrooms?: number;
	squareMeters?: number;
	amenities?: string[];
	images?: string[];
	rating?: number;
	reviews?: number;
	type?: string;
	status?: string;
	featured?: boolean;
	owner?: Owner;
	location?: LocationType;
	propertyType: string;
	availableUnits?: number;
	yearBuilt?: string;
	unit:Unit;
}

interface Tenant {
	id: number;
	firstname: string;
	unit: string;
	phone: string;
	email: string;
	leaseStart: string;
	leaseEnd: string;
	monthlyRent: number;
	status: string;
	avatar: string;
}

interface Owner {
	firstname: string;
	lastname: string;
	type: OwnerType;
	avatar?: string;
	phone?: string;
	email?: string;
	company?: string;
}

interface LocationType {
	address: string;
	city: string;
	nearby?: string[];
	transportation?: string[];
}

interface Unit {
	id: number;
	unitNumber: string;
	floor?: number;
	bedrooms?: number;
	bathrooms?: number;
	squareMeters?: number;
	area:number;
	rentPrice?: number;
	status?: string;
	tenantId?: number;
}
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
	size:number;
    deposit: number;
	floor?: number;
	bedrooms: number;
	bathrooms: number;
  };
};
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
  property: string;
  unit: Unit;
  notes:string;
   lease?: {
	 id: string;
    unit?: {
      id: number;
      bedrooms?: number;
      bathrooms?: number;
    };
    property?: {
      id: number;
      name?: string;
    };
  };
}
interface MaintenanceRequest {
  id: string;
  title: string;
  description: string;
  category?: string | null;
 	status: "completed" | "in progress" | string;
	priority: "High" | "Medium" | "Low" | string;
  createdAt: string;
  property?: Property | null;
  unit?: Unit | null;
  propertyId?: string | null;
  unitId?: string | null;
  assignedToId: number;
  assignedTo?: Owner | null; 
  date: string;
  owner?: Owner | null; 
}
export default function PropertyDetailsPage() {
	const { id } = useParams();
	const { toast } = useToast();

	const [property, setProperty] = useState<Property | null>(null);
	const [tenants, setTenants] = useState<Tenant[]>([]);
	  const [payments, setPayments] = useState<Payment[]>([])
	  	const [maintenanceRequests, setMaintenanceRequests] = useState<
			MaintenanceRequest[]
		>([]);
	const [loading, setLoading] = useState(true);
	const [views, setViews] = useState<number>(0);
	const [error, setError] = useState<string | null>(null);
	const [selectedImage, setSelectedImage] = useState(0);
	const [isFavorite, setIsFavorite] = useState(false);
	 const [leaseData, setLeaseData] = useState<Lease | null>(null);
	  const [ownerData, setOwnerData] = useState<Owner | null>(null); 
	  const backendUrl = "http://localhost:5000";
	const images = property?.images ?? [];
	const amenities = property?.amenities ?? [];
	const location = property?.location;
	const { tenantId } = useParams();
	const { ownerId } = useParams();
	 const [refreshFlag, setRefreshFlag] = useState(false); 
	const [units, setUnits] = useState<Unit[]>([]);
	const MAX_VISIBLE_ITEMS = 3;
	const visibleMaintenanceRequests = maintenanceRequests
  .filter((req) => req.propertyId === property?.id)
  .slice(0, MAX_VISIBLE_ITEMS);


	useEffect(() => {
		async function fetchData() {
			if (!id) return;
			try {
				setLoading(true);
				setError(null);

				const token = localStorage.getItem("accessToken") || "";

				const [propertyRes, unitsRes] = await Promise.all([
					axios.get<Property>(`${backendUrl}/tenant/properties/${id}`, {
						headers: { Authorization: `Bearer ${token}` },
					}),
					axios.get<Unit[]>(`${backendUrl}/properties/${id}/units`, {
						headers: { Authorization: `Bearer ${token}` },
					}),
				]);

				setProperty(propertyRes.data);
				setUnits(unitsRes.data);
			} catch (err: any) {
				setError(
					err.response?.data?.message ||
						err.message ||
						"Failed to load property data."
				);
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [id]);

useEffect(() => {
  async function fetchLeaseAndOwner() {
    if (!id) return;
    setLoading(true);
    setError(null);

    try {
      const leaseRes = await api.get<Lease[]>("/tenant/leases");

      if (!leaseRes.data || leaseRes.data.length === 0) {
        setError("No lease found for this tenant.");
        setLeaseData(null);
        setOwnerData(null);
        return;
      }

      const matchingLease = leaseRes.data.find(
        (lease) => lease.property.id === Number(id)
      );

      if (!matchingLease) {
        setError("No lease found for this property.");
        setLeaseData(null);
        setOwnerData(null);
        return;
      }

      setLeaseData(matchingLease);

      const ownerId = matchingLease.property.ownerId;
      if (ownerId) {
        const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
        setOwnerData(ownerRes.data);
      }

    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch lease data");
      setLeaseData(null);
    } finally {
      setLoading(false);
    }
  }

  fetchLeaseAndOwner();
}, [id]);

const leaseId = leaseData?.id;

useEffect(() => {
  if (!leaseId) return;

  async function fetchPayments() {
    try {
      const res = await api.get<Payment[]>(`/tenant/payments/lease/${leaseId}`);
      setPayments(res.data);
    } catch (error) {
      console.error('Failed to fetch payments by lease', error);
    }
  }

  fetchPayments();
}, [leaseId]);
const propertyId = property?.id?.toString() ?? "";
const unitId = units.length > 0 ? units[0].id.toString() : "";

useEffect(() => {
  async function fetchMaintenanceRequests() {
    if (!property?.id) return;

    try {
      const token = localStorage.getItem("accessToken") || "";
      const params = new URLSearchParams();

      params.append('propertyId', property.id.toString());

      if (leaseData?.unit?.id) {
        params.append('unitId', leaseData.unit.id.toString());
      }

      const response = await axios.get<MaintenanceRequest[]>(
        `${backendUrl}/tenant/maintenance?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setMaintenanceRequests(response.data);
    } catch (err) {
      console.error("Failed to fetch maintenance requests", err);
    }
  }

  fetchMaintenanceRequests();
}, [property, leaseData]);



	const toggleFavorite = () => {
		setIsFavorite(!isFavorite);
		toast({
			title: isFavorite ? "Removed from favorites" : "Added to favorites",
		});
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

	if (error) {
		return (
			<DashboardLayout>
				<p className="text-red-600">{error}</p>
			</DashboardLayout>
		);
	}

	if (!property) {
		return (
			<DashboardLayout>
				<p>Property not found.</p>
			</DashboardLayout>
		);
	}

	const availableUnitsCount = units.filter(
		(unit) => unit.status === "vacant"
	).length;

	const availableUnits = availableUnitsCount;

	const occupancyRate =
		property.totalUnits > 0
			? Math.round((property.occupiedUnits / property.totalUnits) * 100)
			: 0;

	const owner = property.owner;

		  const daysUntilExpiry =
    leaseData && leaseData.endDate
      ? Math.ceil(
          (new Date(leaseData.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      : null;

	  	const getLeaseProgress = (startDate: string, endDate: string) => {
		const start = new Date(startDate).getTime();
		const end = new Date(endDate).getTime();
		const now = new Date().getTime();
		const progress = ((now - start) / (end - start)) * 100;
		return Math.min(Math.max(progress, 0), 100);
	};
const filtered = payments.filter(p =>
  p.status === 'paid' &&
  p.leaseId === leaseData?.id
);

	return (
		<DashboardLayout>
			
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex items-center space-x-4 mb-6">
						<Button
							variant="outline"
							asChild
							className="!border-emerald-300 hover:bg-emerald-50"
						>
							<Link href="/dashboard/tenant/my-properties">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to My Properties
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								{property.name}
							</h1>
							<p className="text-lg text-gray-600 flex items-center">
								<Building className="h-5 w-5 mr-2" />
								Unit  {leaseData?.unit?.unitNumber ?? "N/A"}
							</p>
							{leaseData?.startDate && leaseData?.endDate ? (
  <p className="text-sm text-gray-500 flex items-center mt-1">
    <Calendar className="h-4 w-4 mr-1" />
    Lease: {new Date(leaseData.startDate).toLocaleDateString()} -{" "}
    {new Date(leaseData.endDate).toLocaleDateString()}
  </p>
) : (
  <p className="text-sm text-gray-500 flex items-center mt-1">
    <Calendar className="h-4 w-4 mr-1" />
    Lease: Not available
  </p>
)}

						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								asChild
								className="!border-emerald-300 hover:bg-emerald-50"
							>
								<Link
									href={`/dashboard/tenant/maintenance`}
								>
									<Wrench className="h-4 w-4 mr-2" />
									Request Maintenance
								</Link>
							</Button>
							<Button
								asChild
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
							>
								<Link
									href={`/dashboard/tenant/payments`}
								>
									<DollarSign className="h-4 w-4 mr-2" />
									Make Payment
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{/* Property Overview */}
				<div
					className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<Building className="h-6 w-6 text-emerald-600" />
								<span>Property Overview</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Monthly Rent
									</p>
									<p className="text-2xl font-bold text-emerald-600">
										{leaseData?.unit.monthlyRent.toLocaleString()} ETB
									</p>
									<p className="text-sm text-gray-600">
										  {daysUntilExpiry !== null
                          ? `${daysUntilExpiry} days remaining`
                          : "N/A"}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Unit Details
									</p>
								<p className="text-lg font-semibold text-gray-900">
{leaseData?.unit.size ?? "N/A"} m²
</p>

<p className="text-sm text-gray-600">
  {leaseData?.unit.unitNumber
    ? `${leaseData.unit.bedrooms} bed • ${leaseData.unit.bathrooms} bath`
    : "No unit info available"}
</p>


								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Lease Status
									</p>
									<Badge className="bg-emerald-100 text-emerald-800 font-semibold">
										{property.status}
									</Badge>
									<p className="text-sm text-gray-600">
										  {daysUntilExpiry !== null
                          ? `${daysUntilExpiry} days remaining`
                          : "N/A"}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Payment Status
									</p>
{payments.length > 0 && (
  <Badge className="bg-emerald-100 text-emerald-800 font-semibold">
    {payments[0].status}
  </Badge>
)}

								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Lease Progress & Details */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="text-xl font-bold text-gray-900">
									Lease Information
								</CardTitle>
								<CardDescription>
									Your current lease details and progress
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-6">
								{/* Lease Progress */}
{leaseData?.startDate && leaseData?.endDate ? (
  <div className="space-y-3">
    <div className="flex justify-between items-center">
      <span className="text-sm font-medium text-gray-700">Lease Progress</span>
      <span className="text-sm text-gray-500">
        {daysUntilExpiry !== null ? `${daysUntilExpiry} days remaining` : "N/A"}
      </span>
    </div>

    <Progress
      value={getLeaseProgress(leaseData.startDate, leaseData.endDate)}
      className="h-2"
    />

    <div className="flex justify-between text-xs text-gray-500">
      <span>{new Date(leaseData.startDate).toLocaleDateString()}</span>
      <span>{new Date(leaseData.endDate).toLocaleDateString()}</span>
    </div>
  </div>
) : (
  <div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
    <Calendar className="h-8 w-8 text-gray-400 mb-1" />
    <p className="text-gray-500 text-sm">No lease information available</p>
  </div>
)}


								<Separator />

								{/* Unit Details */}
								<div className="space-y-4">
									<h4 className="font-semibold text-gray-900">Unit Details</h4>
									<div className="grid grid-cols-2 gap-4">
										<div className="text-center p-3 rounded-xl bg-blue-50 border border-blue-200">
											<p className="text-lg font-bold text-blue-600">
  {leaseData?.unit.bedrooms ?? "N/A"}
</p>

											<p className="text-sm text-blue-700">Bedrooms</p>
										</div>
										<div className="text-center p-3 rounded-xl bg-purple-50 border border-purple-200">
											<p className="text-lg font-bold text-purple-600">
  {leaseData?.unit.bathrooms ?? "N/A"}
</p>

											<p className="text-sm text-purple-700">Bathrooms</p>
										</div>
										<div className="text-center p-3 rounded-xl bg-emerald-50 border border-emerald-200">
											<p className="text-lg font-bold text-emerald-600">
  {leaseData?.unit.size ?? "N/A"}
</p>

											<p className="text-sm text-emerald-700">Total Area</p>
										</div>
										<div className="text-center p-3 rounded-xl bg-orange-50 border border-orange-200">
											<p className="text-lg font-bold text-orange-600">
  {property.unit?.floor ?? "0"}
</p>

											<p className="text-sm text-orange-700">Floor</p>
										</div>
									</div>
								</div>

								<Separator />

								{/* Unit Features */}
								<div className="space-y-3">
									<h4 className="font-semibold text-gray-900">Unit Features</h4>
									<div className="grid grid-cols-1 gap-2">
{property?.amenities?.length ? (
  <div className="grid grid-cols-1 gap-2">
    {property.amenities.map((amenity, index) => (
      <div
        key={index}
        className="flex items-center space-x-2 p-2 rounded-lg bg-emerald-50 border border-emerald-100"
      >
        <div className="w-2 h-2 bg-emerald-500 rounded-full" />
        <span className="text-sm text-emerald-700 font-medium">{amenity}</span>
      </div>
    ))}
  </div>
) : (
  <p className="text-sm text-gray-500 italic">No amenities listed</p>
)}

									</div>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Landlord & Quick Actions */}
					<div className="space-y-8">
						{/* Landlord Information */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-800"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Property Owner
									</CardTitle>
									<CardDescription>
										Contact information for your landlord
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										{/* Landlord Info */}
							{property?.owner ? (
  <div className="space-y-4">
    {/* Owner Info */}
    <div className="flex items-center space-x-4 p-4 rounded-xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
      <Avatar className="h-16 w-16 ring-4 ring-purple-200">
        {property.owner.avatar ? (
          <AvatarImage src={property.owner.avatar} />
        ) : (
          <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold text-lg">
            {property.owner.firstname
              ?.split(" ")
              .map((n: string) => n[0])
              .join("") || "PO"}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="flex-1">
        <p className="font-semibold text-lg text-gray-900">
          {`${property.owner.firstname || ""} ${property.owner.lastname || ""}`.trim() || "Unknown Owner"}
        </p>
        <p className="text-sm text-gray-600">Property Owner</p>
        <p className="text-sm text-purple-600 font-medium">
          {property.owner.company || "No company info"}
        </p>
      </div>
    </div>

    {/* Contact Info */}
    <div className="space-y-3">
      <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
          <Phone className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">
            {property.owner.phone || "No phone available"}
          </p>
          <p className="text-xs text-gray-500">Phone</p>
        </div>
      </div>

      <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
          <Mail className="h-5 w-5 text-blue-600" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">
            {property.owner.email || "No email available"}
          </p>
          <p className="text-xs text-gray-500">Email</p>
        </div>
      </div>
    </div>

    {/* <Button
      variant="outline"
      className="w-full border-2 !border-emerald-500 text-gray-600 hover:!border-gray-400"
    >
      Contact Owner
    </Button> */}
  </div>
) : (
  <div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
    <Building className="h-8 w-8 text-gray-400 mb-1" />
    <p className="text-gray-500 text-sm">No landlord information available</p>
  </div>
)}



										<Button className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700">
											Contact Landlord
										</Button>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Quick Actions */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1000"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Quick Actions
									</CardTitle>
									<CardDescription>Manage your rental property</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="grid grid-cols-2 gap-4">
										<Button
											variant="outline"
											className="h-20 flex-col space-y-2 bg-transparent border-emerald-200 hover:bg-emerald-50"
											asChild
										>
											<Link
												href={`/dashboard/tenant/payments`}
											>
												<DollarSign className="h-6 w-6 text-emerald-600" />
												<span className="text-sm">View Payments</span>
											</Link>
										</Button>
										<Button
											variant="outline"
											className="h-20 flex-col space-y-2 bg-transparent border-orange-200 hover:bg-orange-50"
											asChild
										>
											<Link
												href={`/dashboard/tenant/maintenance`}
											>
												<Wrench className="h-6 w-6 text-orange-600" />
												<span className="text-sm">Maintenance</span>
											</Link>
										</Button>
										<Button
											variant="outline"
											className="h-20 flex-col space-y-2 bg-transparent border-blue-200 hover:bg-blue-50"
											asChild
										>
											<Link
												href={`/dashboard/tenant/lease`}
											>
												<FileText className="h-6 w-6 text-blue-600" />
												<span className="text-sm">Lease Details</span>
											</Link>
										</Button>
										<Button
											variant="outline"
											className="h-20 flex-col space-y-2 bg-transparent border-purple-200 hover:bg-purple-50"
										>
											<User className="h-6 w-6 text-purple-600" />
											<span className="text-sm">Lease Renewal</span>
										</Button>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>
				</div>

				{/* Recent Activity */}
				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Recent Payments */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="text-xl font-bold text-gray-900">
									Recent Payments
								</CardTitle>
								<CardDescription>Your latest rent payments</CardDescription>
							</CardHeader>
							<CardContent>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Month</TableHead>
											<TableHead>Amount</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Date</TableHead>
										</TableRow>
									</TableHeader>
<TableBody>
  {leaseData ? (() => {
    const filtered = payments.filter(
      p => p.status === 'paid' && p.lease?.id === leaseData.id
    );

    if (filtered.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={4} className="text-center text-gray-500 py-4">
            No payments available
          </TableCell>
        </TableRow>
      );
    }

    return filtered
      .sort((a, b) => new Date(b.paidDate ?? '').getTime() - new Date(a.paidDate ?? '').getTime())
      .slice(0, 3)
      .map(payment => {
        const paidDate = payment.paidDate ? new Date(payment.paidDate) : null;
        const monthName = paidDate
          ? paidDate.toLocaleString('default', { month: 'long' })
          : 'Unknown';

        return (
          <TableRow key={payment.id}>
            <TableCell className="font-medium">{monthName}</TableCell>
            <TableCell>{payment.amount.toLocaleString()} ETB</TableCell>
            <TableCell>
              <Badge className="bg-emerald-100 text-emerald-800">{payment.status}</Badge>
            </TableCell>
            <TableCell>{paidDate?.toLocaleDateString() || 'N/A'}</TableCell>
          </TableRow>
        );
      });
  })() : (
    <TableRow>
      <TableCell colSpan={4} className="text-center text-gray-500 py-4">
        Loading lease data...
      </TableCell>
    </TableRow>
  )}
</TableBody>









								</Table>
							</CardContent>
						</Card>
					</div>

					{/* Maintenance Requests */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1400"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="text-xl font-bold text-gray-900">
									Maintenance Requests
								</CardTitle>
								<CardDescription>
									Recent maintenance for this property
								</CardDescription>
							</CardHeader>
							<CardContent>
							<div className="space-y-4">
  {visibleMaintenanceRequests.length === 0 ? (
    <div className="flex flex-col items-center justify-center h-[200px] space-y-4">
      <Wrench className="h-12 w-12 text-gray-400" />
      <p className="text-gray-500 text-center">
        No maintenance requests available
      </p>
    </div>
  ) : (
    visibleMaintenanceRequests.map((request) => (
      <div
        key={request.id}
        className="flex items-start space-x-4 p-4 rounded-2xl hover:bg-gradient-to-r hover:from-orange-50 hover:to-blue-50 transition-all duration-300 border border-gray-100"
      >
        <div className="flex-shrink-0 mt-1">
          {request.status === "completed" ? (
            <CheckCircle className="h-6 w-6 text-emerald-500" />
          ) : (
            <Clock className="h-6 w-6 text-orange-500" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 mb-1">
            {request.title}
          </p>
          <p className="text-xs text-gray-600 mb-2">
            {request.description}
          </p>
          <div className="flex items-center justify-between">
           <p className="text-xs text-gray-500">
  {new Date(request.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}
</p>

            <div className="flex items-center space-x-2">
              <Badge
                className={
                  request.priority === "High"
                    ? "bg-red-100 text-red-800"
                    : request.priority === "Medium"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-green-100 text-green-800"
                }
              >
                {request.priority}
              </Badge>
              <Badge
                className={
                  request.status === "completed"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-orange-100 text-orange-800"
                }
              >
                {request.status === "completed" ? "Completed" : "In Progress"}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    ))
  )}
</div>

							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
