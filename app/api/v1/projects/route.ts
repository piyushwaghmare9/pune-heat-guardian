import { NextResponse } from 'next/server';
import { getProjects, addProject } from '@/lib/demo/action-data';
import { requireActiveSessionUser } from '@/lib/firebase/server-auth';
import { ClimateActionProject } from '@/types/action';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get('region');
  const visibility = searchParams.get('visibility'); // e.g. "public"
  
  let projects = getProjects();
  
  if (region) {
    projects = projects.filter(p => p.regionId === region);
  }
  
  if (visibility === 'public') {
    // Only verified projects are visible to the public
    projects = projects.filter(p => p.status === 'Verified' || p.status === 'Monitoring' || p.status === 'Completed');
  }

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const authResult = await requireActiveSessionUser();
  if (authResult.error) {
    return authResult.error;
  }
  const user = authResult.user;
  
  try {
    const data = await request.json();
    
    // Server-side validation
    if (!data.name || !data.actionType || !data.regionId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    const newProject: ClimateActionProject = {
      id: `proj-${Date.now()}`,
      name: data.name,
      description: data.description || "",
      actionType: data.actionType,
      regionId: data.regionId,
      coordinatorId: user.id,
      organizationId: user.role === 'ORGANIZATION' ? user.id : undefined,
      status: "Draft",
      treesPlanned: data.treesPlanned,
      species: data.species,
      areaSqM: data.areaSqM,
      targetStartDate: data.targetStartDate || new Date().toISOString(),
      targetCompletionDate: data.targetCompletionDate || new Date().toISOString(),
      dataStatus: "demo",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      milestones: []
    };
    
    const saved = addProject(newProject);
    return NextResponse.json({ project: saved }, { status: 201 });
    
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request format' }, { status: 400 });
  }
}
