import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/client";
import { useProjectStore } from "@/store/project";

export function RunsPage() {
  const { currentProject } = useProjectStore();
  const root = currentProject?.root;

  const query = useQuery({
    queryKey: ["runs", root],
    queryFn: () => api.runs({ root }),
    enabled: !!root,
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-title">Runs</div>
          <div className="muted">Execution history for the current workspace.</div>
        </div>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Run</th>
            <th>Feature</th>
            <th>Stage</th>
            <th>Status</th>
            <th>Trigger</th>
            <th>Started</th>
          </tr>
        </thead>
        <tbody>
          {(query.data?.runs || []).map((run: any) => (
            <tr key={run.runId}>
              <td>{run.runId}</td>
              <td>{run.featureId}</td>
              <td>{run.stage}</td>
              <td><span className={`badge ${run.status}`}>{run.status}</span></td>
              <td>{run.trigger}</td>
              <td>{run.startedAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
