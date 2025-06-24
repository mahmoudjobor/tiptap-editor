import { useState, ChangeEvent } from "react";

export const TagField = ({ tags, addTag, removeTag, maxTags, disabled }) => {
  const [userInput, setUserInput] = useState("");

  // Convert tags to array if it's a string
  const tagArray = Array.isArray(tags) ? tags : (typeof tags === 'string' ? tags.split(',') : []);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setUserInput(value);
  
    // Split input by commas and add tags
    const newTags = value.split(",").map(tag => tag.trim()).filter(tag => tag);
    
    // Only add tags if there's at least one comma or Enter is pressed
    if (newTags.length > 0 && tagArray.length + newTags.length <= maxTags) {
      // Check for comma or Enter key
      if (value.includes(",") || e.key === "Enter") {
        newTags.forEach(tag => {
          if (tag.length <= 12) {
            addTag(tag);
          }
        });
        setUserInput(""); // Clear input after adding tags
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      
      // Split input by commas and add tags
      const newTags = userInput.split(",").map(tag => tag.trim()).filter(tag => tag);
      if (newTags.length > 0 && tagArray.length + newTags.length <= maxTags) {
        newTags.forEach(tag => {
            addTag(tag);
        });
        setUserInput(""); // Clear input after adding tags
      }
    }
  };

  return (
    <div className="flex flex-col w-full">
      <input
        name="keyword_tags"
        type="text"
        placeholder={
          tagArray.length < maxTags
            ? "Add Research Fields (comma separated)"
            : `You can only enter max. of ${maxTags} tags`
        }
        className="w-full border border-gray-300 rounded-md px-4 py-2 focus:ring-1 focus:ring-inset focus:ring-green-600"
        onKeyDown={handleKeyPress}
        onChange={handleInputChange}
        value={userInput}
        disabled={tagArray.length === maxTags || disabled}
      />
    {tags && tags!='' && (
      <div className="flex flex-row flex-wrap gap-3 mt-4">
        {tagArray.map((tag, index) => (
          <span
            key={`${index}-${tag}`}
            className="inline-flex items-start justify-start px-3 py-2 rounded-[32px] text-sm shadow-sm font-medium bg-green-100 text-green-800 mr-2"
          >
            {tag}
            <button
              disabled={disabled}
              className="ml-2 hover:text-blue-500"
              onClick={() => removeTag(tag)}
              title={`Remove ${tag}`}
            >
              &times;
            </button>
          </span>
        ))}
      </div>
    )}
    </div>
  );
};