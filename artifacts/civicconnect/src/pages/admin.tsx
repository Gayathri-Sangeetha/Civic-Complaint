import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { 
  Search, 
  Filter, 
  Loader2, 
  MapPin, 
  Calendar,
  CheckCircle,
  Clock,
  Inbox,
  XCircle,
  User as UserIcon,
  Tag
} from "lucide-react";

import { 
  useListAllComplaints, 
  getListAllComplaintsQueryKey,
  useUpdateComplaintStatus,
  useGetComplaintSummary,
  getGetComplaintSummaryQueryKey,
  ComplaintPriority,
  ComplaintStatus
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuRadioGroup, 
  DropdownMenuRadioItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STATUS_COLORS: Record<string, string> = {
  [ComplaintStatus.Submitted]: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 hover:bg-blue-100",
  [ComplaintStatus.In_Progress]: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-100",
  [ComplaintStatus.Resolved]: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 hover:bg-emerald-100",
  [ComplaintStatus.Rejected]: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-100",
};

const PRIORITY_COLORS: Record<string, string> = {
  [ComplaintPriority.Low]: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 hover:bg-emerald-100",
  [ComplaintPriority.Medium]: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 hover:bg-purple-100",
  [ComplaintPriority.High]: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 hover:bg-red-100",
};

export default function Admin() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: summary, isLoading: loadingSummary } = useGetComplaintSummary({
    query: {
      queryKey: getGetComplaintSummaryQueryKey(),
      enabled: true,
    }
  });

  const { data: complaints, isLoading: loadingComplaints } = useListAllComplaints({
    query: {
      queryKey: getListAllComplaintsQueryKey(),
      enabled: true,
    }
  });

  const updateMutation = useUpdateComplaintStatus({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Status updated",
          description: "The complaint status has been updated successfully.",
        });
        queryClient.invalidateQueries({ queryKey: getListAllComplaintsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetComplaintSummaryQueryKey() });
        setSelectedComplaint(null);
      },
      onError: () => {
        toast({
          title: "Update failed",
          description: "Could not update the complaint status.",
          variant: "destructive",
        });
      },
    }
  });

  const handleStatusUpdate = (id: string, status: ComplaintStatus) => {
    updateMutation.mutate({ id, data: { status } });
  };

  // Filter complaints
  const filteredComplaints = complaints?.filter(c => {
    const matchesSearch = 
      c.title.toLowerCase().includes(search.toLowerCase()) || 
      c.location.toLowerCase().includes(search.toLowerCase()) ||
      c.userName.toLowerCase().includes(search.toLowerCase());
      
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="container mx-auto p-4 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage and resolve civic issues across the city</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-8">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-muted rounded-lg">
              <Inbox className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total</p>
              <h3 className="text-2xl font-bold">{loadingSummary ? "-" : summary?.total || 0}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-700 dark:bg-blue-900/30 rounded-lg">
              <Inbox className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">New</p>
              <h3 className="text-2xl font-bold">{loadingSummary ? "-" : summary?.submitted || 0}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-amber-100 text-amber-700 dark:bg-amber-900/30 rounded-lg">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Active</p>
              <h3 className="text-2xl font-bold">{loadingSummary ? "-" : summary?.inProgress || 0}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 rounded-lg">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Resolved</p>
              <h3 className="text-2xl font-bold">{loadingSummary ? "-" : summary?.resolved || 0}</h3>
            </div>
          </CardContent>
        </Card>
        
        <Card className="hidden lg:block">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-slate-100 text-slate-700 dark:bg-slate-800 rounded-lg">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Rejected</p>
              <h3 className="text-2xl font-bold">{loadingSummary ? "-" : summary?.rejected || 0}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by title, location, or reporter..." 
            className="pl-9 bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2 bg-white">
              <Filter className="h-4 w-4" />
              {statusFilter === "all" ? "All Statuses" : statusFilter.replace("_", " ")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
              <DropdownMenuRadioItem value="all">All Statuses</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value={ComplaintStatus.Submitted}>Submitted</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value={ComplaintStatus.In_Progress}>In Progress</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value={ComplaintStatus.Resolved}>Resolved</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value={ComplaintStatus.Rejected}>Rejected</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* List */}
      <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
        {loadingComplaints ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !filteredComplaints || filteredComplaints.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            No complaints found matching your filters.
          </div>
        ) : (
          <div className="divide-y">
            {filteredComplaints.map((complaint) => (
              <div 
                key={complaint.id} 
                className="p-4 hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => setSelectedComplaint(complaint)}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-lg leading-tight">{complaint.title}</h3>
                      <Badge variant="secondary" className={STATUS_COLORS[complaint.status] || ""}>
                        {complaint.status.replace("_", " ")}
                      </Badge>
                      <Badge variant="secondary" className={PRIORITY_COLORS[complaint.priority] || ""}>
                        {complaint.priority} Priority
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center text-sm text-muted-foreground gap-x-4 gap-y-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5" />
                        {complaint.category}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {complaint.location}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {format(new Date(complaint.createdAt), "MMM d, yyyy")}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <UserIcon className="h-3.5 w-3.5" />
                        {complaint.userName}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          Update Status
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuRadioGroup 
                          value={complaint.status} 
                          onValueChange={(val) => handleStatusUpdate(complaint.id, val as ComplaintStatus)}
                        >
                          <DropdownMenuRadioItem value={ComplaintStatus.Submitted}>Submitted</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value={ComplaintStatus.In_Progress}>In Progress</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value={ComplaintStatus.Resolved}>Resolved</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value={ComplaintStatus.Rejected}>Rejected</DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      {selectedComplaint && (
        <Dialog open={!!selectedComplaint} onOpenChange={(open) => !open && setSelectedComplaint(null)}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <div className="flex items-center justify-between mt-2 mb-1">
                <div className="flex flex-wrap gap-2">
                  <Badge className={STATUS_COLORS[selectedComplaint.status] || ""} variant="secondary">
                    {selectedComplaint.status.replace("_", " ")}
                  </Badge>
                  <Badge className={PRIORITY_COLORS[selectedComplaint.priority] || ""} variant="secondary">
                    {selectedComplaint.priority} Priority
                  </Badge>
                </div>
                <span className="text-sm text-muted-foreground">
                  Reported {format(new Date(selectedComplaint.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                </span>
              </div>
              <DialogTitle className="text-xl">{selectedComplaint.title}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Category</p>
                  <p className="font-medium">{selectedComplaint.category}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Location</p>
                  <p className="font-medium">{selectedComplaint.location}</p>
                </div>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Description</p>
                <div className="p-4 bg-muted/30 rounded-lg text-sm whitespace-pre-wrap leading-relaxed">
                  {selectedComplaint.description}
                </div>
              </div>
              
              <div className="space-y-1 pt-4 border-t">
                <p className="text-sm font-medium text-muted-foreground">Reporter Information</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="h-8 w-8 bg-primary/10 text-primary rounded-full flex items-center justify-center">
                    <UserIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-none">{selectedComplaint.userName}</p>
                    <p className="text-sm text-muted-foreground">{selectedComplaint.userEmail}</p>
                  </div>
                </div>
              </div>
              
              <div className="pt-4 border-t flex items-center justify-between">
                <p className="text-sm font-medium">Change Status:</p>
                <div className="flex gap-2 flex-wrap justify-end">
                  {Object.values(ComplaintStatus).map((status) => (
                    <Button 
                      key={status}
                      size="sm" 
                      variant={selectedComplaint.status === status ? "default" : "outline"}
                      onClick={() => handleStatusUpdate(selectedComplaint.id, status)}
                      disabled={selectedComplaint.status === status || updateMutation.isPending}
                    >
                      {status.replace("_", " ")}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
