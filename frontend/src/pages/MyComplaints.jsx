import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, RefreshCw, Mic, Search } from "lucide-react";

import { getComplaints } from "../api";
import ComplaintCard from "../components/ComplaintCard";

const STATUS_FILTERS = ["All", "Submitted", "Assigned", "In Progress", "Resolved"];

function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [query, setQuery] = useState("");

  async function loadComplaints() {
    setLoading(true);
    setError("");

    try {
      const result = await getComplaints();
      setComplaints(result.complaints || []);
    } catch {
      setError("Could not connect to the Janswar backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComplaints();
  }, []);

  const filteredComplaints = complaints.filter((item) => {
    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (item.complaint_id || item.id).toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="page-container">
      <div className="page-header inline-header">
        <div>
          <span className="eyebrow">MY COMPLAINTS</span>
          <h1>Your civic voice history.</h1>
          <p>
            All complaints are retrieved live from the Janswar SQLite database.
          </p>
        </div>

        <div className="button-row">
          <Link to="/new" className="primary-button">
            <Mic size={17} />
            New Complaint
          </Link>

          <button
            type="button"
            className="secondary-button"
            onClick={loadComplaints}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-pills">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`language-button ${statusFilter === status ? "active" : ""}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="search-inline">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by ID, category, or location..."
          />
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      {loading ? (
        <div className="empty-state">
          <div className="loader"></div>
          Loading complaints...
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={45} />
          <h2>No complaints found</h2>
          <p>
            {complaints.length === 0
              ? "Your submitted civic complaints will appear here."
              : "No complaints match your selected filter."}
          </p>
          <Link to="/new" className="primary-button" style={{ marginTop: "10px" }}>
            <Mic size={17} />
            Speak Your First Complaint
          </Link>
        </div>
      ) : (
        <div className="complaint-list">
          {filteredComplaints.map((complaint) => (
            <ComplaintCard
              key={complaint.complaint_id || complaint.id}
              complaint={complaint}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyComplaints;
