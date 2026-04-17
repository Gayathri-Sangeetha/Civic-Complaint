import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Loader2, FileText, MapPin, Tag } from "lucide-react";
import { format } from "date-fns";

import { 
  useCheckDuplicateComplaint,
  useCreateComplaint, 
  useListMyComplaints, 
  getListMyComplaintsQueryKey,
  getListMapComplaintsQueryKey,
  ComplaintPriority,
  ComplaintStatus
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const complaintSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  category: z.string().min(2, "Please select a category"),
  location: z.string().min(2, "Location must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  latitude: z.coerce
    .number()
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90"),
  longitude: z.coerce
    .number()
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
});

type ComplaintFormValues = z.infer<typeof complaintSchema>;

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

export default function Dashboard() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: complaints, isLoading } = useListMyComplaints({
    query: {
      queryKey: getListMyComplaintsQueryKey(),
      enabled: true,
    }
  });

  const form = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      title: "",
      category: "",
      location: "",
      description: "",
      latitude: 40.7128,
      longitude: -74.006,
    },
  });

  const createMutation = useCreateComplaint({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Complaint submitted",
          description: "Your report has been sent to the city.",
        });
        queryClient.invalidateQueries({ queryKey: getListMyComplaintsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMapComplaintsQueryKey() });
        setIsDialogOpen(false);
        setDuplicateWarning("");
        form.reset();
      },
      onError: (error: any) => {
        toast({
          title: "Submission failed",
          description: error.message || "Failed to submit your complaint. Please try again.",
          variant: "destructive",
        });
      },
    },
  });

  const duplicateMutation = useCheckDuplicateComplaint({
    mutation: {
      onError: (error: any) => {
        toast({
          title: "Duplicate check failed",
          description: error.message || "Could not check for duplicate complaints. Please try again.",
          variant: "destructive",
        });
      },
    },
  });

  const onSubmit = (data: ComplaintFormValues) => {
    // If a warning is already visible, this submit means the user chose to continue anyway.
    if (duplicateWarning) {
      createMutation.mutate({ data });
      return;
    }

    duplicateMutation.mutate(
      { data },
      {
        onSuccess: (result) => {
          if (result.hasDuplicate) {
            setDuplicateWarning(result.message);
            return;
          }

          createMutation.mutate({ data });
        },
      },
    );
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    setDuplicateWarning("");
  };

  const clearDuplicateWarning = () => {
    setDuplicateWarning("");
  };

  return (
    <div className="container mx-auto p-4 py-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Complaints</h1>
          <p className="text-muted-foreground mt-1">Track the status of issues you've reported</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <PlusCircle className="h-4 w-4" />
              Report New Issue
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Report a Civic Issue</DialogTitle>
              <DialogDescription>
                Provide details about the problem to help city staff resolve it quickly.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Short Title</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="E.g., Large pothole on Main St"
                          {...field}
                          onChange={(event) => {
                            clearDuplicateWarning();
                            field.onChange(event);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select
                          onValueChange={(value) => {
                            clearDuplicateWarning();
                            field.onChange(value);
                          }}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Roads & Streets">Roads & Streets</SelectItem>
                            <SelectItem value="Lighting">Lighting</SelectItem>
                            <SelectItem value="Parks & Trees">Parks & Trees</SelectItem>
                            <SelectItem value="Garbage & Recycling">Garbage & Recycling</SelectItem>
                            <SelectItem value="Water & Sewer">Water & Sewer</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="123 Oak Ave intersection"
                            {...field}
                            onChange={(event) => {
                              clearDuplicateWarning();
                              field.onChange(event);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* For this beginner version, users type coordinates manually.
                    Later this can be upgraded to a clickable map or browser geolocation. */}
                <div className="rounded-lg border bg-muted/30 p-4">
                  <p className="mb-3 text-sm font-medium">Map Coordinates</p>
                  <p className="mb-4 text-xs text-muted-foreground">
                    Enter the latitude and longitude for the complaint location. Example for New York City: 40.7128, -74.0060.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="latitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Latitude</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" placeholder="40.7128" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="longitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Longitude</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" placeholder="-74.0060" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Detailed Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe the issue in detail. The more context you provide, the easier it is for staff to locate and fix." 
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {duplicateWarning && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                    <p className="font-semibold">{duplicateWarning}</p>
                    <p className="mt-1">
                      Review the details above. If this is still a new report, click Submit Report again to continue.
                    </p>
                  </div>
                )}
                
                <div className="flex justify-end pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="mr-2">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending || duplicateMutation.isPending}>
                    {createMutation.isPending
                      ? "Submitting..."
                      : duplicateMutation.isPending
                        ? "Checking..."
                        : duplicateWarning
                          ? "Submit Anyway"
                          : "Submit Report"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : !complaints || complaints.length === 0 ? (
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No complaints yet</h3>
            <p className="text-muted-foreground max-w-md mb-6">
              You haven't reported any issues. When you spot a problem in the city, report it here so we can get it fixed!
            </p>
            <Button onClick={() => setIsDialogOpen(true)}>Report your first issue</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {complaints.map((complaint) => (
            <Card key={complaint.id} className="overflow-hidden flex flex-col transition-all hover:shadow-md">
              <CardHeader className="pb-3 border-b bg-muted/10">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary" className={STATUS_COLORS[complaint.status] || ""}>
                      {complaint.status.replace("_", " ")}
                    </Badge>
                    <Badge variant="secondary" className={PRIORITY_COLORS[complaint.priority] || ""}>
                      {complaint.priority} Priority
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(complaint.createdAt), "MMM d, yyyy")}
                  </span>
                </div>
                <CardTitle className="text-lg mt-2 line-clamp-1" title={complaint.title}>
                  {complaint.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 flex-1">
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <Tag className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{complaint.category}</span>
                  </div>
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                    <span className="line-clamp-2">{complaint.location}</span>
                  </div>
                  {typeof complaint.latitude === "number" && typeof complaint.longitude === "number" && (
                    <div className="text-xs text-muted-foreground">
                      Coordinates: {complaint.latitude.toFixed(4)}, {complaint.longitude.toFixed(4)}
                    </div>
                  )}
                  <div className="mt-4 pt-4 border-t border-dashed">
                    <p className="line-clamp-3 text-foreground/80">{complaint.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
