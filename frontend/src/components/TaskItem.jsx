import React from 'react';
import { CheckCircle, Circle, Trash2 } from 'lucide-react';
import './Modal.css';

const TaskItem = ({ task, onToggle, onDelete }) => {
  const isCompleted = task.status === 'completed';

  return (
    <div className={`task-item ${isCompleted ? 'completed' : ''}`}>
      <button className="task-toggle" onClick={onToggle}>
        {isCompleted ? (
          <CheckCircle size={24} className="icon-completed" />
        ) : (
          <Circle size={24} className="icon-incomplete" />
        )}
      </button>
      <span className="task-title">{task.title}</span>
      <button className="task-delete" onClick={onDelete} title="Delete Task">
        <Trash2 size={20} />
      </button>
    </div>
  );
};

export default TaskItem;
