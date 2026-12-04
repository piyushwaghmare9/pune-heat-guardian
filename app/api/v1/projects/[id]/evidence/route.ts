import { NextResponse } from 'next/server';
import { addEvidence, getProjectById } from '@/lib/demo/action-data';
import { requireActiveSessionUser } from '@/lib/firebase/server-auth';
import { ProjectEvidence } from '@/types/action';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireActiveSessionUser();
  const { id } = await params;

  if (authResult.error) {
    return authResult.error;
  }
  const user = authResult.user;
  
  const project = getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }
  
  // Authorization: Only coordinator or admin can submit evidence
  if (user.role !== 'ADMIN' && project.coordinatorId !== user.id && project.organizationId !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  
  try {
    const data = await request.json();
    
    if (!data.description || !data.type) {
      return NextResponse.json({ error: 'Missing required evidence fields' }, { status: 400 });
    }
    
    const evidence: ProjectEvidence = {
      id: `ev-${Date.now()}`,
      projectId: id,
      submittedBy: user.id,
      type: data.type,
      description: data.description,
      fileUrl: data.fileUrl,
      submittedAt: new Date().toISOString(),
      verificationStatus: 'Pending',
    };
    
    const saved = addEvidence(evidence);
    
    return NextResponse.json({ evidence: saved }, { status: 201 });
    
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request format' }, { status: 400 });
  }
}
