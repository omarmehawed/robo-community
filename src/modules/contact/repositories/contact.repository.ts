import "server-only";
import { getPrismaClient } from "@/lib/prisma";
import { type ContactSubmissionRecord } from "../types/contact.types";

export interface CreateContactSubmissionData {
  name: string;
  email: string;
  subject: string;
  message: string;
  consentAcceptedAt: Date;
}

export interface ContactRepository {
  create(data: CreateContactSubmissionData): Promise<ContactSubmissionRecord>;
}

/**
 * Write-only Prisma repository for public contact submissions.
 * Public callers must NEVER be able to read or list stored contact messages.
 */
export const prismaContactRepository: ContactRepository = {
  async create(data: CreateContactSubmissionData): Promise<ContactSubmissionRecord> {
    const prisma = getPrismaClient();
    const record = await prisma.contactSubmission.create({
      data: {
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        status: "PENDING",
        consentAcceptedAt: data.consentAcceptedAt,
      },
      select: {
        id: true,
        createdAt: true,
      },
    });
    return record;
  },
};
