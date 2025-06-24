import { Tooltip } from "@chakra-ui/tooltip";

const TooltipHorizon = (props) => {
  const { extra, trigger, content, placement } = props;
  return (
    <Tooltip
    style={{ zIndex: 9999 }}
    contentProps={{ style: { zIndex: 9999, position: 'absolute' } }} // Ensure content also has high z-index
    placement={placement}
    label={content}
    className={`absolute w-max rounded-xl py-3 px-4 text-sm shadow-xl shadow-shadow-500 dark:!bg-navy-700 dark:shadow-none ${extra}`}
  >
    {trigger}
  </Tooltip>
  );
};

export default TooltipHorizon;
