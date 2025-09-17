"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Building,
  MapPin,
  Users,
  DollarSign,
  Eye,
  Calendar,
  Mail,
  Phone,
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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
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
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";
interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  type: string;
  totalUnits?: number;
  occupiedUnits?: number;
  pricePerUnit?: number;
  status?: string;
  description?: string;
  amenities?: string[];
  images?: string[];
  units?: any[];
  tenants?: any[];
  ownerId?: string;
}

export default function PropertyDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const propertyId = String(params.id || "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [property, setProperty] = useState<any | null>(null);
  const [owner, setOwner] = useState<any | null>(null);

  const statusColor = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800";
      case "maintenance":
        return "bg-orange-100 text-orange-800";
      case "inactive":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const unitStatusColor = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "occupied":
        return "bg-green-100 text-green-800";
      case "vacant":
        return "bg-yellow-100 text-yellow-800";
      case "maintenance":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");

      try {
        // Fetch the property
        const res = await api.get<Property>(`/admin/properties/${propertyId}`);
        const p = res.data;

        // Derive values safely
        const totalUnits =
          p.totalUnits ?? (Array.isArray(p.units) ? p.units.length : 0);
        const occupiedUnits =
          p.occupiedUnits ?? (Array.isArray(p.tenants) ? p.tenants.length : 0);
        const monthlyRevenue = Number(p.pricePerUnit || 0) * occupiedUnits;

        // Set property in state
        setProperty({
          id: p.id,
          name: p.name,
          address: p.address,
          city: p.city,
          propertyType: p.type,
          totalUnits,
          occupiedUnits,
          monthlyRevenue,
          status: p.status || "active",
          description: p.description || "",
          amenities: Array.isArray(p.amenities) ? p.amenities : [],
          images: Array.isArray(p.images) ? p.images : [],
          units: Array.isArray(p.units) ? p.units : [],
          tenants: Array.isArray(p.tenants) ? p.tenants : [],
          ownerId: p.ownerId,
          pricePerUnit: Number(p.pricePerUnit || 0),
        });

        if (p.ownerId) {
          try {
            const ownerRes = await api.get(`/admin/${p.ownerId}`);
            setOwner(ownerRes.data);
          } catch {
            setOwner(null);
          }
        }
      } catch (e: any) {
        setError(e?.response?.data?.message || "Failed to load property");
      } finally {
        setLoading(false);
      }
    };

    if (propertyId) load();
  }, [propertyId]);

  const occupancyRate = useMemo(() => {
    if (!property) return 0;
    if (!property.totalUnits) return 0;
    return Math.round((property.occupiedUnits / property.totalUnits) * 100);
  }, [property]);

  const resolvedImages = useMemo(() => {
    if (!property) return [] as string[];
    return (property.images || []).map((img: string) =>
      img.startsWith("http")
        ? img
        : `${process.env.NEXT_PUBLIC_API_URL}/uploads/properties/${img}`
    );
  }, [property]);

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/properties/${propertyId}`);
      toast({
        title: "ንብረት ተሰርዟል / Property Deleted",
        description: `${property?.name || "Property"} has been removed`,
      });
      router.push("/dashboard/admin/properties");
    } catch (e: any) {
      toast({
        title: "Delete failed",
        description: e?.response?.data?.message || "Unexpected error",
        variant: "destructive",
      });
    }
  };

  if (error || !property) {
    return (
      <DashboardLayout>
        <div className="p-8 text-center text-red-600">{error || ""}</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/admin/properties">
                <ArrowLeft className="h-4 w-4 mr-2" />
                ተመለስ / Back
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
                የንብረት ዝርዝር / Property Details
              </h1>
              <p className="text-gray-600 mt-1">
                ሙሉ የንብረት መረጃ እና ስታቲስቲክስ / Complete property information and
                statistics
              </p>
            </div>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" asChild>
              <Link href={`/dashboard/admin/properties/${propertyId}/edit`}>
                <Edit className="h-4 w-4 mr-2" />
                አርም / Edit
              </Link>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  ሰርዝ / Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    ንብረት ሰርዝ / Delete Property
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete {property.name}? This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>ተወው / Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    ሰርዝ / Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Property Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-2xl">{property.name}</CardTitle>
                  <CardDescription className="flex items-center mt-2">
                    <MapPin className="h-4 w-4 mr-1" />
                    {[property.address, property.city]
                      .filter(Boolean)
                      .join(", ")}
                  </CardDescription>
                </div>
                <Badge className={statusColor(property.status)}>
                  {property.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-emerald-50 rounded-lg">
                  <Building className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-emerald-600">
                    {property.totalUnits}
                  </p>
                  <p className="text-sm text-gray-600">
                    ጠቅላላ ክፍሎች / Total Units
                  </p>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-600">
                    {occupancyRate}%
                  </p>
                  <p className="text-sm text-gray-600">መኖሪያ / Occupancy</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <DollarSign className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-purple-600">
                    {(property.monthlyRevenue / 1000).toFixed(0)}K
                  </p>
                  <p className="text-sm text-gray-600">
                    ወርሃዊ ገቢ / Monthly Revenue
                  </p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <Building className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-orange-600">
                    {property.occupiedUnits}
                  </p>
                  <p className="text-sm text-gray-600">የተያዙ / Occupied</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">መግ���ጫ / Description</h4>
                  <p className="text-gray-600">
                    {property.description || "No description provided."}
                  </p>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold mb-3">
                    ተጨማሪ አገልግሎቶች / Amenities
                  </h4>
                  {property.amenities && property.amenities.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {property.amenities.map(
                        (amenity: string, index: number) => (
                          <div
                            key={index}
                            className="flex items-center space-x-2 text-sm"
                          >
                            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                            <span>{amenity}</span>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No amenities listed.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Owner Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-600" />
                <span>የባለቤት መረጃ / Owner Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src="/placeholder-user.jpg" />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white font-bold">
                      {owner
                        ? `${(owner.firstname || "")[0] || ""}${
                            (owner.lastname || "")[0] || ""
                          }`
                        : "--"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">
                      {owner
                        ? `${owner.firstname ?? ""} ${
                            owner.lastname ?? ""
                          }`.trim() || owner.email
                        : "-"}
                    </p>
                    <p className="text-sm text-gray-600">Property Owner</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{owner?.email || "-"}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{owner?.phone || "-"}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Property Images */}
        <Card>
          <CardHeader>
            <CardTitle>የንብረት ምስሎች / Property Images</CardTitle>
          </CardHeader>
          <CardContent>
            {resolvedImages.map((image: string, index: number) => (
              <div key={index} className="relative group">
                <img
                  src={image}
                  alt={`${property.name} - Image ${index + 1}`}
                  className="w-full h-32 object-cover rounded-lg"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300 rounded-lg flex items-center justify-center">
                  <Eye className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Units Overview */}
        <Card>
          <CardHeader>
            <CardTitle>የክፍሎች ዝርዝር / Units Overview</CardTitle>
            <CardDescription>
              ሁሉም ክፍሎች እና ሁኔታቸው / All units and their status
            </CardDescription>
          </CardHeader>
          <CardContent>
            {Array.isArray(property.units) && property.units.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ክፍል / Unit</TableHead>
                    <TableHead>ተከራይ / Tenant</TableHead>
                    <TableHead>ወርሃዊ ክራይ / Monthly Rent</TableHead>
                    <TableHead>ሁኔታ / Status</TableHead>
                    <TableHead>የውል ማብቂያ / Lease End</TableHead>
                    <TableHead className="text-right">
                      እርምጃዎች / Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {property.units.map((u: any, idx: number) => {
                    const tenantFirstName = u.lease?.tenant?.firstName || null;
                    const tenantLastName = u.lease?.tenant?.lastName || null;
                    const tenantName =
                      tenantFirstName && tenantLastName
                        ? `${tenantFirstName} ${tenantLastName}`
                        : "N/A";

                    const status =
                      u.status ||
                      (tenantName !== "N/A" ? "occupied" : "vacant");

                    const rent = u.rent ?? property.pricePerUnit ?? 0;

                    const leaseEnd =
                      u.lease?.leaseEnd || u.leaseEnd || u.lease_end || null;

                    return (
                      <TableRow key={u.id || idx}>
                        <TableCell className="font-medium">
                          Unit {u.id || idx + 1}
                        </TableCell>
                        <TableCell>{tenantName}</TableCell>
                        <TableCell>
                          {Number(rent).toLocaleString()} ETB
                        </TableCell>
                        <TableCell>
                          <Badge className={unitStatusColor(status)}>
                            {status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {leaseEnd
                            ? new Date(leaseEnd).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-gray-500">No units data available.</p>
            )}
          </CardContent>
        </Card>

        {/* Maintenance History */}
        <Card>
          <CardHeader>
            <CardTitle>የጥገና ታሪክ / Maintenance History</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">
              No maintenance data available.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
