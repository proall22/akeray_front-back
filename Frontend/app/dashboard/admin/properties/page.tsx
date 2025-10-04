"use client";

import axios from "axios";
import { useState, useEffect } from "react";
import {
  Building,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  MapPin,
  Users,
  DollarSign,
  TrendingUp,Tag,Trash2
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import DashboardLayout from "@/components/dashboard-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";


type Property = {
  id: number;
  name: string;
  address: string;
  totalUnits: number;
  pricePerUnit: number;
  status: string;
  images?: string[];
  listingType?: "rent" | "sell" | "both";
  units?: Unit[]; 
  owner:Owner;
  revenue: number;  
  availability: string;
	availableUnits: number;
	monthlyRent: number;
  monthlyRevenue:number
	salePrice: number;
  occupiedUnits:number
	rating: number;
	reviews: number;
	amenities: string[];
	featured: boolean;
	minLeaseTerm?: number;
	salePriceRange?: [number, number];
	rentPriceRange?: [number, number];
	squareMeters: number; 
};

interface Props {
  id: string;
}

interface Stats {
  propertiesCount: number;
  totalRevenue: number;
  occupancyRate: number;
  activeTenants: number;
}

interface Unit {
  id: number;
  status: "occupied" | "vacant" | "maintenance" | string;
  propertyId: number;
  monthlyRent:number
}
type Owner = {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  profileImage:string
};
export default function OwnerPropertiesPage(props: Props) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  	const [filterListingType, setFilterListingType] = useState("all");

const filteredProperties = properties.filter((property) => {
  const matchesSearch =
    property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (`${property.owner?.firstname ?? ''} ${property.owner?.lastname ?? ''}`)
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

  const matchesFilter =
    filterStatus === "all" || property.status === filterStatus;

  const matchesListingType =
    filterListingType === "all" ||
    property.listingType === filterListingType ||
    property.listingType === "both";

  return matchesSearch && matchesFilter && matchesListingType;
});


  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const backendUrl = "http://localhost:5000";
  const [stats, setStats] = useState<Stats>({
  propertiesCount: 0,
  totalRevenue: 0,
  occupancyRate: 0,
  activeTenants: 0,
});

useEffect(() => {
    async function fetchPropertiesWithUnits() {
      try {
        const propertyResp = await api.get<Property[]>("/properties");

        const propertiesWithUnits = await Promise.all(
          propertyResp.data.map(async (property) => {
            const unitsResp = await api.get<Unit[]>(`/properties/${property.id}/units`);
            return {
              ...property,
              units: unitsResp.data,
            };
          })
        );

        setProperties(propertiesWithUnits);
      } catch (err: any) {
        console.error(err);
        setError("Failed to load properties.");
      } finally {
        setLoading(false);
      }
    }

    fetchPropertiesWithUnits();
  }, []);

const handleEdit = (id: number) => {
  router.push(`/dashboard/admin/properties/${id}/edit`);  
};

const handleView = (id: number) => {
  router.push(`/dashboard/admin/properties/${id}`); 
};


  const filtered = properties.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || p.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

function getOccupancyRate(units?: Unit[], totalUnits?: number): string {
  if (!units || !totalUnits) return '0%';
  const occupied = units.filter((u) => u.status?.toLowerCase() === "occupied").length;
  const rate = (occupied / totalUnits) * 100;
  return `${rate.toFixed(1)}%`;
}


const totalUnits = properties.reduce((sum, p) => sum + (p.totalUnits || 0), 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "!bg-emerald-100 !text-emerald-800";
      case "maintenance":
        return "bg-orange-100 text-orange-800";
      case "inactive":
      default:
        return "bg-gray-100 text-gray-800";
    }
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


  return (
    <DashboardLayout>
     <div className="space-y-6">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
							ንብረቶች / Properties
						</h1>
						<p className="text-gray-600 mt-1">
							ሁሉንም ንብረቶችዎን እና ክፍሎችዎን ያስተዳድሩ / Manage all your properties and
							units
						</p>
					</div>
					<Button
						asChild
						className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
					>
						<Link href="/dashboard/admin/properties/new">
							<Plus className="h-4 w-4 mr-2" />
							ንብረት ጨምር / Add Property
						</Link>
					</Button>
				</div>

				<div className="flex flex-col sm:flex-row gap-4">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
						<Input
							placeholder="ንብረቶችን፣ አድራሻዎችን ወይም ባለቤቶችን ይፈልጉ... / Search properties, addresses, or owners..."
							className="pl-10"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline">
									<Filter className="h-4 w-4 mr-2" />
									Status: {filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Properties
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("active")}>
									Active
								</DropdownMenuItem>
								<DropdownMenuItem
									onClick={() => setFilterStatus("maintenance")}
								>
									Under Maintenance
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("inactive")}>
									Inactive
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>

						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline">
									<Tag className="h-4 w-4 mr-2" />
									Type:{" "}
									{filterListingType === "all" ? "All" : filterListingType}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Listing Type</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterListingType("all")}>
									All Types
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterListingType("rent")}>
									For Rent
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterListingType("sell")}>
									For Sale
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterListingType("both")}>
									Both
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{filteredProperties.map((property, index) => (
						<Card
							key={property.id}
							className="hover-scale fade-in"
							style={{ animationDelay: `${index * 100}ms` }}
						>
							<div className="relative">
								<img
												src={
													property.images?.length
														? `${backendUrl}${property.images[0]}`
														: "/default.jpg"
												}
												alt={property.name}
												className="w-full h-48 object-cover rounded-t-lg"
											/>
								<Badge
									className={`absolute top-3 right-3 ${getStatusColor(
										property.status
									)}`}
								>
									{property.status}
								</Badge>
								<Badge
									className={`absolute top-3 left-3 ${
										property.listingType === "rent"
											? "!bg-blue-100 !text-blue-800"
											: property.listingType === "sell"
											? "!bg-emerald-100 !text-emerald-800"
											: "bg-purple-100 text-purple-800"
									}`}
								>
									{property.listingType === "rent"
										? "For Rent"
										: property.listingType === "sell"
										? "For Sale"
										: "Rent & Sale"}
								</Badge>
							</div>

							<CardHeader className="pb-3">
								<div className="flex items-start justify-between">
									<div>
										<CardTitle className="text-lg font-semibold">
											{property.name}
										</CardTitle>
										<CardDescription className="flex items-center mt-1">
											<MapPin className="h-4 w-4 mr-1" />
											{property.address}
										</CardDescription>
									</div>
								</div>
							</CardHeader>

							<CardContent className="space-y-4">
								<div className="grid grid-cols-3 gap-4 text-center">
									<div>
										<div className="flex items-center justify-center mb-1">
											<Building className="h-4 w-4 text-gray-500" />
										</div>
										<p className="text-sm font-medium">{property.totalUnits}</p>
										<p className="text-xs text-gray-500">Total Units</p>
									</div>
							<div>
  <div className="flex items-center justify-center mb-1">
    <Users className="h-4 w-4 text-gray-500" />
  </div>
  <p className="text-sm font-medium">
    {property.totalUnits && property.units
      ? `${(
          (property.units.filter((u) => u.status?.toLowerCase() === "occupied").length /
          property.totalUnits) * 10
        ).toFixed(1)}%`
      : '0%'}
  </p>
  <p className="text-xs text-gray-500">Occupancy Rate</p>
</div>


									<div>
										<div className="flex items-center justify-center mb-1">
											{property.listingType === "sell" ||
											property.listingType === "both" ? (
												<Tag className="h-4 w-4 text-gray-500" />
											) : (
												<DollarSign className="h-4 w-4 text-gray-500" />
											)}
										</div>
										{property.listingType === "sell" ? (
											<>
												<p className="text-sm font-medium">
													{property.salePrice
														? (property.salePrice / 1000000).toFixed(1) + "M"
														: "N/A"}
												</p>
												<p className="text-xs text-gray-500">Sale Price</p>
											</>
										) : property.listingType === "both" ? (
											<>
												<p className="text-sm font-medium">
													{property.monthlyRevenue
														? (property.monthlyRevenue / 1000).toFixed(0) + "K"
														: "N/A"}
												</p>
												<p className="text-xs text-gray-500">Rent/Sale</p>
											</>
										) : (
											<>
												<p className="text-sm font-medium">
  {property.units && property.units.length > 0
    ? `${(property.units.reduce((sum, unit) => sum + unit.monthlyRent, 0) / property.units.length / 1000).toFixed(0)}K ETB`
    : "N/A"}
</p>
<p className="text-xs text-gray-500">Monthly</p>

											</>
										)}
									</div>
								</div>

								<div className="flex items-center space-x-2 pt-2 border-t">
									                         <Avatar className="h-16 w-16 ring-4 ring-purple-200">
  <AvatarImage
    src={
      property.owner.profileImage
        ? property.owner.profileImage.startsWith('http')
          ? property.owner.profileImage
          : `http://localhost:5000${property.owner.profileImage}`
        : undefined
    }
    alt={`${property.owner.firstname ?? ''} ${property.owner.lastname ?? ''}`}
  />
  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold text-lg">
    {property.owner.firstname?.charAt(0) ?? ''}
    {property.owner.lastname?.charAt(0) ?? ''}
  </AvatarFallback>
</Avatar>

									<span className="text-sm text-gray-600">
										Owner: {property.owner.firstname}
									</span>
								</div>

								{property.listingType !== "sell" && property.minLeaseTerm && (
									<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-200">
										<p className="text-xs text-blue-700">
											Min Lease: {property.minLeaseTerm} months
										</p>
									</div>
								)}

								<div className="flex space-x-2 pt-2">
									<Button
										variant="outline"
										size="sm"
										className="flex-1 bg-transparent"
										asChild
									>
										<Link href={`/dashboard/admin/properties/${property.id}`}>
											<Eye className="h-4 w-4 mr-1" />
											View
										</Link>
									</Button>
									<Button
										variant="outline"
										size="sm"
										className="flex-1 bg-transparent"
										asChild
									>
										<Link
											href={`/dashboard/admin/properties/${property.id}/edit`}
										>
											<Edit className="h-4 w-4 mr-1" />
											Edit
										</Link>
									</Button>
									<AlertDialog>
										<AlertDialogTrigger asChild>
											<Button
												variant="outline"
												size="sm"
												className="text-red-600 hover:text-red-700 bg-transparent"
											>
												<Trash2 className="h-4 w-4" />
											</Button>
										</AlertDialogTrigger>
										<AlertDialogContent>
											<AlertDialogHeader>
												<AlertDialogTitle>Delete Property</AlertDialogTitle>
												<AlertDialogDescription>
													Are you sure you want to delete "{property.name}"?
													This action cannot be undone.
												</AlertDialogDescription>
											</AlertDialogHeader>
											<AlertDialogFooter>
												<AlertDialogCancel>Cancel</AlertDialogCancel>
												<AlertDialogAction className="bg-red-600 hover:bg-red-700">
													Delete
												</AlertDialogAction>
											</AlertDialogFooter>
										</AlertDialogContent>
									</AlertDialog>
								</div>
							</CardContent>
						</Card>
					))}
				</div>

				{filteredProperties.length === 0 && (
					<Card className="text-center py-12">
						<CardContent>
							<Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-2">
								No properties found
							</h3>
							<p className="text-gray-600 mb-4">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "Get started by adding your first property."}
							</p>
							{!searchTerm && filterStatus === "all" && (
								<Button asChild>
									<Link href="/dashboard/admin/properties/new">
										<Plus className="h-4 w-4 mr-2" />
										Add Property
									</Link>
								</Button>
							)}
						</CardContent>
					</Card>
				)}
			</div>
    </DashboardLayout>
  );
}

function StatsCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <Card className="hover:shadow-md border-l-4 border-emerald-300 bg-white/90 transition-all">
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className="p-3 bg-emerald-50 rounded-full shadow">{icon}</div>
      </CardContent>
    </Card>
  );
}
