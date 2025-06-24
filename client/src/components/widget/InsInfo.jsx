import Card from "../card";

const InsInfo = ({ icon, title, subtitle, iconbg, titlecolor }) => {
  return (
    <Card extra="!flex-row flex-grow items-center rounded-[20px] bg-gray-50 shadow-lg">
      <div className="ml-[18px] flex h-[40px] w-auto flex-row items-center">
        <div className={`rounded-full ${iconbg} p-0 dark:bg-navy-700`}>
          <span className="flex items-center text-brand-500 dark:text-white">
            <img
              src={icon}
              alt={title}
              style={{ objectFit: 'cover' }}
              className="h-12 w-12 rounded-full"
            />
          </span>
        </div>
      </div>

      <div className="h-20 ml-4 flex w-auto flex-col justify-center">
        <p className={`font-dm text-sm font-medium text-left ${titlecolor}`}>{title}</p>
        <h4 className="text-lg font-bold text-navy-700 dark:text-white text-left">
          {subtitle}
        </h4>
      </div>
    </Card>
  );
};

export default InsInfo;
