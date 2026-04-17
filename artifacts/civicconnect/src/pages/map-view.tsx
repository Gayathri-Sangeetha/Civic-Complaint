import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import {
  ComplaintPriority,
  ComplaintStatus,
  getListMapComplaintsQueryKey,
  useListMapComplaints,
} from "@workspace/api-client-react";
import { Loader2, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS_COLORS: Record<string, string> = {
  [ComplaintStatus.Submitted]: "bg-blue-100 text-blue-800",
  [ComplaintStatus.In_Progress]: "bg-amber-100 text-amber-800",
  [ComplaintStatus.Resolved]: "bg-emerald-100 text-emerald-800",
  [ComplaintStatus.Rejected]: "bg-slate-100 text-slate-800",
};

const PRIORITY_COLORS: Record<string, string> = {
  [ComplaintPriority.Low]: "bg-emerald-100 text-emerald-800",
  [ComplaintPriority.Medium]: "bg-purple-100 text-purple-800",
  [ComplaintPriority.High]: "bg-red-100 text-red-800",
};

// Leaflet's default marker image files can be tricky in Vite apps.
// A tiny HTML marker keeps this beginner-friendly and avoids extra asset setup.
const complaintIcon = L.divIcon({
  className: "civic-marker",
  html: `<span></span>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

export default function MapView() {
  const { data: complaints, isLoading } = useListMapComplaints({
    query: {
      queryKey: getListMapComplaintsQueryKey(),
      enabled: true,
    },
  });

  // Only complaints with valid coordinates can be placed on the map.
  const mappedComplaints =
    complaints?.filter(
      (complaint) =>
        typeof complaint.latitude === "number" &&
        typeof complaint.longitude === "number",
    ) || [];

  const firstComplaint = mappedComplaints[0];
  const mapCenter: [number, number] = firstComplaint
    ? [firstComplaint.latitude!, firstComplaint.longitude!]
    : [40.7128, -74.006];

  return (
    <div className="container mx-auto p-4 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Map View</h1>
        <p className="text-muted-foreground mt-1">
          View submitted civic complaints as markers on a map.
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-muted/20">
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Complaint Locations
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex min-h-[520px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : mappedComplaints.length === 0 ? (
            <div className="flex min-h-[520px] flex-col items-center justify-center p-8 text-center">
              <MapPin className="mb-4 h-12 w-12 text-muted-foreground" />
              <h2 className="mb-2 text-xl font-semibold">No mapped complaints yet</h2>
              <p className="max-w-md text-muted-foreground">
                Complaints will appear here after users submit reports with latitude and longitude coordinates.
              </p>
            </div>
          ) : (
            <MapContainer center={mapCenter} zoom={12} className="h-[520px] w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {mappedComplaints.map((complaint) => (
                <Marker
                  key={complaint.id}
                  position={[complaint.latitude!, complaint.longitude!]}
                  icon={complaintIcon}
                >
                  <Popup>
                    <div className="space-y-2">
                      <p className="font-semibold">{complaint.title}</p>
                      <p>
                        <strong>Category:</strong> {complaint.category}
                      </p>
                      <p>
                        <strong>Location:</strong> {complaint.location}
                      </p>
                      <Badge className={STATUS_COLORS[complaint.status] || ""}>
                        {complaint.status}
                      </Badge>
                      <Badge className={PRIORITY_COLORS[complaint.priority] || ""}>
                        {complaint.priority} Priority
                      </Badge>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}