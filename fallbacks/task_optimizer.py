import sys
import json
import re

def optimize_tasks(requirements):
    # Default tasks if nothing matches
    tasks = []
    
    # Simple rule-based keyword matching to extract tasks from project description
    req_lower = requirements.lower()
    
    # Phase 1: Planning
    tasks.append({
        "id": "T-101",
        "title": "Requirements Alignment & Architecture Design",
        "description": "Align on requirements and design the system architecture.",
        "phase": "Planning",
        "duration_hours": 4,
        "priority": "High",
        "assigned_to": "Lead Architect",
        "dependencies": []
    })
    
    # Phase 2: Design
    if any(k in req_lower for k in ["ui", "design", "frontend", "landing", "page", "website", "interface", "css"]):
        tasks.append({
            "id": "T-201",
            "title": "UI/UX Mockups & Design System",
            "description": "Create high-fidelity mockups and define color palettes, typography, and component styles.",
            "phase": "Design",
            "duration_hours": 8,
            "priority": "Medium",
            "assigned_to": "UI/UX Designer",
            "dependencies": ["T-101"]
        })
    
    # Phase 3: Development
    dev_deps = ["T-101"]
    if any(k in req_lower for k in ["ui", "design", "frontend", "landing", "page", "website", "interface", "css"]):
        dev_deps.append("T-201")
        tasks.append({
            "id": "T-301",
            "title": "Frontend Interface Implementation",
            "description": "Develop the responsive frontend views using HTML/CSS/JS and set up client-side routing.",
            "phase": "Development",
            "duration_hours": 16,
            "priority": "High",
            "assigned_to": "Frontend Developer",
            "dependencies": dev_deps
        })
        
    if any(k in req_lower for k in ["db", "database", "backend", "api", "server", "auth", "login", "sql"]):
        tasks.append({
            "id": "T-302",
            "title": "Backend API & Database Schema Setup",
            "description": "Design database schema, set up Express/FastAPI server, and implement REST/GraphQL endpoints.",
            "phase": "Development",
            "duration_hours": 12,
            "priority": "High",
            "assigned_to": "Backend Developer",
            "dependencies": ["T-101"]
        })
        
    if any(k in req_lower for k in ["auth", "login", "security", "jwt"]):
        tasks.append({
            "id": "T-303",
            "title": "Authentication & Authorization Security",
            "description": "Implement JWT-based user authentication, role-based access control, and secure password hashing.",
            "phase": "Development",
            "duration_hours": 8,
            "priority": "High",
            "assigned_to": "Security Engineer",
            "dependencies": ["T-302"]
        })
        
    if any(k in req_lower for k in ["payment", "stripe", "billing", "invoice", "checkout"]):
        tasks.append({
            "id": "T-304",
            "title": "Payment Gateway Integration",
            "description": "Integrate Stripe/PayPal SDK, set up webhooks, and implement billing subscription flows.",
            "phase": "Development",
            "duration_hours": 10,
            "priority": "Medium",
            "assigned_to": "Backend Developer",
            "dependencies": ["T-302"]
        })

    # If no specific dev tasks were added, add a general one
    if not any(t["phase"] == "Development" for t in tasks):
        tasks.append({
            "id": "T-300",
            "title": "Core Application Development",
            "description": "Implement core business logic, components, and basic application flows.",
            "phase": "Development",
            "duration_hours": 20,
            "priority": "High",
            "assigned_to": "Fullstack Developer",
            "dependencies": ["T-101"]
        })

    # Phase 4: Testing & QA
    qa_deps = [t["id"] for t in tasks if t["phase"] == "Development"]
    tasks.append({
        "id": "T-401",
        "title": "Integration Testing & QA",
        "description": "Write end-to-end integration tests, perform cross-browser testing, and fix critical bugs.",
        "phase": "Testing",
        "duration_hours": 6,
        "priority": "Medium",
        "assigned_to": "QA Engineer",
        "dependencies": qa_deps
    })
    
    # Phase 5: Deployment
    tasks.append({
        "id": "T-501",
        "title": "CI/CD Pipeline Setup & Cloud Deployment",
        "description": "Configure GitHub Actions, set up AWS/Vercel hosting, and deploy the application to production.",
        "phase": "Deployment",
        "duration_hours": 4,
        "priority": "Medium",
        "assigned_to": "DevOps Engineer",
        "dependencies": ["T-401"]
    })

    # Calculate timeline (simple scheduling heuristic)
    # Assumes sequential execution of dependent tasks and parallel execution of independent tasks
    current_time = 0
    task_start_times = {}
    
    for task in tasks:
        # Start time is the max of the end times of its dependencies
        start = 0
        for dep in task["dependencies"]:
            if dep in task_start_times:
                dep_end = task_start_times[dep] + next(t["duration_hours"] for t in tasks if t["id"] == dep)
                start = max(start, dep_end)
        
        task_start_times[task["id"]] = start
        task["start_day"] = round(start / 8, 1) # 8-hour work day
        task["end_day"] = round((start + task["duration_hours"]) / 8, 1)
        task["status"] = "Pending"

    total_hours = sum(t["duration_hours"] for t in tasks)
    total_days = max(t["end_day"] for t in tasks)
    
    return {
        "tasks": tasks,
        "metrics": {
            "total_tasks": len(tasks),
            "total_estimated_hours": total_hours,
            "project_duration_days": total_days,
            "critical_path_length_hours": max(task_start_times[t["id"]] + t["duration_hours"] for t in tasks)
        }
    }

if __name__ == "__main__":
    try:
        # Read from stdin or argument
        if len(sys.argv) > 1:
            reqs = sys.argv[1]
        else:
            reqs = sys.stdin.read()
            
        if not reqs.strip():
            reqs = "General software development project."
            
        result = optimize_tasks(reqs)
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)
