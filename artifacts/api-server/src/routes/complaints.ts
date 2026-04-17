import { Router, type IRouter } from "express";
import {
  CheckDuplicateComplaintBody,
  CheckDuplicateComplaintResponse,
  CreateComplaintBody,
  GetComplaintSummaryResponse,
  ListAllComplaintsResponse,
  ListMapComplaintsResponse,
  ListMyComplaintsResponse,
  UpdateComplaintStatusBody,
  UpdateComplaintStatusParams,
  UpdateComplaintStatusResponse,
} from "@workspace/api-zod";
import { connectToMongoDB } from "../lib/mongodb";
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from "../middlewares/auth";
import {
  ComplaintModel,
  type ComplaintDocument,
} from "../models/Complaint";

const router: IRouter = Router();

function getPriorityFromDescription(description: string) {
  const urgentWords = ["urgent", "danger", "accident"];
  const lowerDescription = description.toLowerCase();

  // Beginner-friendly rule: any urgent word makes the complaint High priority.
  if (urgentWords.some((word) => lowerDescription.includes(word))) {
    return "High";
  }

  return "Medium";
}

function normalizeForDuplicateCheck(value: string) {
  return value.trim().toLowerCase();
}

function isSimilarText(firstValue: string, secondValue: string) {
  const first = normalizeForDuplicateCheck(firstValue);
  const second = normalizeForDuplicateCheck(secondValue);

  if (!first || !second) {
    return false;
  }

  // Simple beginner-friendly comparison: similar means one text contains the other.
  return first.includes(second) || second.includes(first);
}

function mightBeDuplicate(complaint: ComplaintDocument, newComplaint: { category: string; title: string; location: string }) {
  const sameCategory =
    normalizeForDuplicateCheck(complaint.category) === normalizeForDuplicateCheck(newComplaint.category);
  const similarTitle = isSimilarText(complaint.title, newComplaint.title);
  const similarLocation = isSimilarText(complaint.location, newComplaint.location);

  return sameCategory && (similarTitle || similarLocation);
}

// MongoDB documents include extra fields, so this function shapes them for the frontend.
function toApiComplaint(complaint: ComplaintDocument) {
  return {
    id: complaint._id.toString(),
    title: complaint.title,
    category: complaint.category,
    location: complaint.location,
    description: complaint.description,
    status: complaint.status,
    priority: complaint.priority || "Medium",
    latitude: complaint.latitude,
    longitude: complaint.longitude,
    userId: complaint.userId.toString(),
    userName: complaint.userName,
    userEmail: complaint.userEmail,
    createdAt: complaint.createdAt.toISOString(),
    updatedAt: complaint.updatedAt.toISOString(),
  };
}

router.post(
  "/complaints/check-duplicate",
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      await connectToMongoDB();
      const body = CheckDuplicateComplaintBody.parse(req.body);
      const complaints = (await ComplaintModel.find()) as ComplaintDocument[];

      const hasDuplicate = complaints.some((complaint) => mightBeDuplicate(complaint, body));

      res.json(
        CheckDuplicateComplaintResponse.parse({
          hasDuplicate,
          message: hasDuplicate ? "This issue may already be reported" : "No duplicate found",
        }),
      );
    } catch (error) {
      next(error);
    }
  },
);

router.post("/complaints", requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    await connectToMongoDB();
    // Validate the complaint form fields before saving them.
    const body = CreateComplaintBody.parse(req.body);
    const user = req.currentUser;

    if (!user) {
      res.status(401).json({ message: "Please log in first." });
      return;
    }

    const complaint = (await ComplaintModel.create({
      ...body,
      status: "Submitted",
      priority: getPriorityFromDescription(body.description),
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
    })) as ComplaintDocument;

    res.status(201).json(UpdateComplaintStatusResponse.parse(toApiComplaint(complaint)));
  } catch (error) {
    next(error);
  }
});

router.get(
  "/complaints/mine",
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      await connectToMongoDB();
      const complaints = (await ComplaintModel.find({
        userId: req.currentUser?._id,
      }).sort({ createdAt: -1 })) as ComplaintDocument[];

      // Newest complaints appear first so users can quickly see recent submissions.
      res.json(ListMyComplaintsResponse.parse(complaints.map(toApiComplaint)));
    } catch (error) {
      next(error);
    }
  },
);

router.get("/complaints/map", requireAuth, async (_req, res, next) => {
  try {
    await connectToMongoDB();
    const complaints = (await ComplaintModel.find().sort({
      createdAt: -1,
    })) as ComplaintDocument[];

    // The map page needs every complaint that has coordinates so it can place markers.
    res.json(ListMapComplaintsResponse.parse(complaints.map(toApiComplaint)));
  } catch (error) {
    next(error);
  }
});

router.get(
  "/admin/complaints",
  requireAuth,
  requireAdmin,
  async (_req, res, next) => {
    try {
      await connectToMongoDB();
      const complaints = (await ComplaintModel.find().sort({
        createdAt: -1,
      })) as ComplaintDocument[];

      res.json(ListAllComplaintsResponse.parse(complaints.map(toApiComplaint)));
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  "/admin/complaints/:id/status",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      await connectToMongoDB();
      const params = UpdateComplaintStatusParams.parse(req.params);
      const body = UpdateComplaintStatusBody.parse(req.body);
      const complaint = (await ComplaintModel.findByIdAndUpdate(
        params.id,
        { status: body.status },
        { new: true },
      )) as ComplaintDocument | null;

      if (!complaint) {
        res.status(404).json({ message: "Complaint not found." });
        return;
      }

      res.json(UpdateComplaintStatusResponse.parse(toApiComplaint(complaint)));
    } catch (error) {
      next(error);
    }
  },
);

router.get("/complaints/summary", requireAuth, async (_req, res, next) => {
  try {
    await connectToMongoDB();
    const complaints = (await ComplaintModel.find()) as ComplaintDocument[];

    // The summary keeps the first version useful without adding complex analytics.
    res.json(
      GetComplaintSummaryResponse.parse({
        total: complaints.length,
        submitted: complaints.filter((item) => item.status === "Submitted").length,
        inProgress: complaints.filter((item) => item.status === "In Progress").length,
        resolved: complaints.filter((item) => item.status === "Resolved").length,
        rejected: complaints.filter((item) => item.status === "Rejected").length,
      }),
    );
  } catch (error) {
    next(error);
  }
});

export default router;