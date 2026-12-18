import { PersonaPulseApp } from "@/components/PersonaPulseApp";
import { getDbInfo, getExperimentDetail, listExperiments } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [experiments, dbInfo] = await Promise.all([
    listExperiments(),
    getDbInfo(),
  ]);

  const firstDetail = experiments[0]
    ? await getExperimentDetail(experiments[0].id)
    : null;

  const aiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  return (
    <PersonaPulseApp
      initialExperiments={experiments}
      initialDetail={firstDetail}
      initialDbLabel={dbInfo.label}
      aiModel={aiModel}
    />
  );
}
