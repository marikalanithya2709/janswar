import { Link } from "react-router-dom";
import { MapPin, Calendar, ArrowRight } from "lucide-react";

function ComplaintCard({ complaint }) {
  const complaintId = complaint.complaint_id || complaint.id;
  const createdAt = complaint.created_at || complaint.createdAt;

  return (
    <Link
      to={`/complaint/${complaintId}`}
      className="complaint-card"
    >
      <div className="card-top">
        <span className="complaint-id">{complaintId}</span>

        <span
          className={`status status-${complaint.status
            .toLowerCase()
            .replaceAll(" ", "-")}`}
        >
          {complaint.status}
        </span>
      </div>

      <h3>{complaint.category}</h3>

      <p className="description">{complaint.description}</p>

      <div className="card-meta">
        <span className="meta-item">
          <MapPin size={13} />
          {complaint.location}
        </span>
        <span className="meta-item">
          <Calendar size={13} />
          {new Date(createdAt).toLocaleDateString()}
        </span>
        <span className="meta-item view-details">
          Details <ArrowRight size={13} />
        </span>
      </div>
    </Link>
  );
}

export default ComplaintCard;
