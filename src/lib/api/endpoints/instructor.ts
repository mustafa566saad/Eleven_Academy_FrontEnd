import { apiClient } from "@/lib/api/client";
import type { PagedResult } from "@/types/api";
import type { MaterialType } from "@/types/enums";
import type {
  AssignmentAttachmentDto,
  AssignmentDetailDto,
  AssignmentSummaryDto,
  AttendanceRecordDto,
  BulkMarkAttendanceRequest,
  BulkMarkAttendanceResultDto,
  CohortEvaluableStudentDto,
  CohortRubricLookupDto,
  CohortSummaryDto,
  CreateAssignmentRequest,
  CreateEvaluationRequest,
  EvaluationDetailResponse,
  GradeSubmissionRequest,
  InstructorEvaluationListItemDto,
  InstructorSubmissionDetailDto,
  InstructorSubmissionSummaryDto,
  MaterialDto,
  SessionRosterDto,
  UpdateAssignmentRequest,
  UpdateAttendanceRequest,
  UpdateEvaluationRequest,
  UpdateMaterialRequest,
} from "@/types/instructor";

/* ---------------- Cohorts Lookup (when permitted) ---------------- */

export function listAvailableCohorts(page = 1, pageSize = 50) {
  return apiClient.get<PagedResult<CohortSummaryDto>>("/admin/cohorts", {
    params: { page, pageSize },
  });
}

/* ---------------- Materials ---------------- */

export function listCohortMaterials(cohortId: string, page = 1, pageSize = 20) {
  return apiClient.get<PagedResult<MaterialDto>>(
    `/instructor/cohorts/${cohortId}/materials`,
    { params: { page, pageSize } }
  );
}

export function uploadCohortMaterial(
  cohortId: string,
  payload: {
    title: string;
    description?: string;
    type: MaterialType;
    file: File;
  }
) {
  const formData = new FormData();
  formData.append("Title", payload.title);
  if (payload.description) formData.append("Description", payload.description);
  formData.append("Type", String(payload.type));
  formData.append("File", payload.file);

  return apiClient.upload<MaterialDto>(
    `/instructor/cohorts/${cohortId}/materials`,
    formData
  );
}

export function updateMaterial(id: string, payload: UpdateMaterialRequest) {
  return apiClient.put<MaterialDto>(`/instructor/materials/${id}`, payload);
}

export function deleteMaterial(id: string) {
  return apiClient.delete(`/instructor/materials/${id}`);
}

/* ---------------- Assignments & Attachments ---------------- */

export function listCohortAssignments(
  cohortId: string,
  params?: { filter?: string; page?: number; pageSize?: number }
) {
  return apiClient.get<PagedResult<AssignmentSummaryDto>>(
    `/instructor/cohorts/${cohortId}/assignments`,
    {
      params: {
        filter: params?.filter,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    }
  );
}

export function getAssignmentDetail(id: string) {
  return apiClient.get<AssignmentDetailDto>(`/instructor/assignments/${id}`);
}

export function createCohortAssignment(
  cohortId: string,
  payload: CreateAssignmentRequest
) {
  return apiClient.post<AssignmentDetailDto>(
    `/instructor/cohorts/${cohortId}/assignments`,
    payload
  );
}

export function updateAssignment(id: string, payload: UpdateAssignmentRequest) {
  return apiClient.put<AssignmentDetailDto>(
    `/instructor/assignments/${id}`,
    payload
  );
}

export function deleteAssignment(id: string) {
  return apiClient.delete(`/instructor/assignments/${id}`);
}

export function uploadAssignmentAttachment(assignmentId: string, file: File) {
  const formData = new FormData();
  formData.append("File", file);
  return apiClient.upload<AssignmentAttachmentDto>(
    `/instructor/assignments/${assignmentId}/attachments`,
    formData
  );
}

export function deleteAssignmentAttachment(
  assignmentId: string,
  attachmentId: string
) {
  return apiClient.delete(
    `/instructor/assignments/${assignmentId}/attachments/${attachmentId}`
  );
}

/* ---------------- Submissions & Grading ---------------- */

export function listAssignmentSubmissions(
  assignmentId: string,
  params?: {
    graded?: boolean;
    late?: boolean;
    attempts?: string;
    page?: number;
    pageSize?: number;
  }
) {
  return apiClient.get<PagedResult<InstructorSubmissionSummaryDto>>(
    `/instructor/assignments/${assignmentId}/submissions`,
    {
      params: {
        graded: params?.graded,
        late: params?.late,
        attempts: params?.attempts,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    }
  );
}

export function getInstructorSubmissionDetail(id: string) {
  return apiClient.get<InstructorSubmissionDetailDto>(
    `/instructor/submissions/${id}`
  );
}

export function gradeSubmission(id: string, payload: GradeSubmissionRequest) {
  return apiClient.patch<InstructorSubmissionDetailDto>(
    `/instructor/submissions/${id}/grade`,
    payload
  );
}

/* ---------------- Session Attendance ---------------- */

export function getSessionAttendanceRoster(sessionId: string) {
  return apiClient.get<SessionRosterDto>(
    `/instructor/sessions/${sessionId}/attendance`
  );
}

export function bulkMarkSessionAttendance(
  sessionId: string,
  payload: BulkMarkAttendanceRequest
) {
  return apiClient.put<BulkMarkAttendanceResultDto>(
    `/instructor/sessions/${sessionId}/attendance`,
    payload
  );
}

export function updateSingleAttendance(
  recordId: string,
  payload: UpdateAttendanceRequest
) {
  return apiClient.patch<AttendanceRecordDto>(
    `/instructor/attendance/${recordId}`,
    payload
  );
}

/* ---------------- Rubric Evaluations ---------------- */

export function getCohortRubricsLookup(cohortId: string) {
  return apiClient.get<CohortRubricLookupDto[]>(
    `/instructor/cohorts/${cohortId}/rubrics`
  );
}

export function getCohortEvaluableStudents(cohortId: string) {
  return apiClient.get<CohortEvaluableStudentDto[]>(
    `/instructor/cohorts/${cohortId}/students`
  );
}

export function listCohortEvaluations(
  cohortId: string,
  params?: {
    studentId?: string;
    rubricId?: string;
    isVisible?: boolean;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }
) {
  return apiClient.get<PagedResult<InstructorEvaluationListItemDto>>(
    `/instructor/cohorts/${cohortId}/evaluations`,
    {
      params: {
        studentId: params?.studentId,
        rubricId: params?.rubricId,
        isVisible: params?.isVisible,
        from: params?.from,
        to: params?.to,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    }
  );
}

export function getInstructorEvaluationDetail(id: string) {
  return apiClient.get<EvaluationDetailResponse>(
    `/instructor/evaluations/${id}`
  );
}

export function createEvaluation(payload: CreateEvaluationRequest) {
  return apiClient.post<EvaluationDetailResponse>(
    "/instructor/evaluations",
    payload
  );
}

export function updateEvaluation(
  id: string,
  payload: UpdateEvaluationRequest
) {
  return apiClient.put<EvaluationDetailResponse>(
    `/instructor/evaluations/${id}`,
    payload
  );
}
