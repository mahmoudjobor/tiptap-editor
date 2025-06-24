import React, { useMemo, useState } from "react";
import { useNavigate } from 'react-router-dom';
import Card from "../../../components/card";
import Progress from "../../../components/progress";
import Tooltip from "../../../components/tooltip";

import { EyeIcon, PencilIcon } from '@heroicons/react/24/solid';
import moment from 'moment';
import {
    createColumnHelper,
    flexRender,
    getCoreRowModel,
    getSortedRowModel,
    useReactTable,
  } from "@tanstack/react-table";
  import avatarholder from '../../../assets/avatar-holder.png'

  const columnHelper = createColumnHelper();

  export default function StudentProjectsTable(props) {
    const navigate = useNavigate();
    const { tableData } = props;
    const [sorting, setSorting] = useState([]);
    const [filterText, setFilterText] = useState('');

    // console.log(tableData);

    // Ensure tableData is an array and not undefined
    const defaultData = useMemo(() => {
      if (!tableData) return [];
      if (!Array.isArray(tableData)) return [tableData];
      return tableData;
    }, [tableData]);

    // Filter data based on input
    const filteredData = useMemo(() => {
      if (!filterText) return defaultData;

      return defaultData.filter(row => 
        Object.values(row).some(value => 
          String(value).toLowerCase().includes(filterText.toLowerCase())
        )
      );
    }, [defaultData, filterText]);

    const columns = [
    columnHelper.accessor("subjecttitle", {
      id: "subjecttitle",
      header: () => (
        <p className="text-xs font-bold text-gray-600 dark:text-white">Title</p>
      ),
      cell: (info) => (
        
        <p className="text-sm font-bold text-blue-900 dark:text-white text-wrap">
          {info.getValue() || ''}
        
        </p>
      ),
    }),
    columnHelper.accessor("projecttypename", {
      id: "projecttypename",
      header: () => (
        <p className="text-xs font-bold text-gray-600 dark:text-white">Type</p>
      ),
      cell: (info) => (
        <p className="text-xs font-bold text-navy-700 dark:text-white">
          {info.getValue() || ''}
        </p>
      ),
    }),
    columnHelper.accessor("advisors", {
      id: "advisors",
      header: () => (
        <p className="text-xs font-bold text-gray-600 dark:text-white">Advisor</p>
      ),
      cell: (info) => {
        const advisors = info.row.original?.advisors;
        return (
          <div className="flex flex-col text-xs font-bold text-navy-700 dark:text-white w-full">
            {Array.isArray(advisors) && advisors.length > 0 ? (
              advisors.map((advisor, index) => {
                if (!advisor || typeof advisor !== 'object') return null;
                return (
                  <div key={index} className="flex items-center my-1 w-full">
                    <img
                      src={advisor.avatar || avatarholder}
                      alt={advisor.fullname || ''}
                      className="h-6 w-6 rounded-full mr-2"
                    />
                    <span className="text-xs font-bold text-navy-700 dark:text-white">
                      {advisor.fullname || 'Unknown'}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-xs font-bold text-red-500 dark:text-white">
                Not Assigned Yet
              </div>
            )}
          </div>
        );
      },
    }),
    columnHelper.accessor("subadvisors", {
      id: "subadvisors",
      header: () => (
        <p className="text-xs font-bold text-gray-600 dark:text-white">Sub-advisors</p>
      ),
      cell: (info) => {
        const subadvisors = info.row.original?.subadvisors;
        return (
          <div className="text-xs text-navy-700 dark:text-white">
            {Array.isArray(subadvisors) && subadvisors.length > 0 ? (
              subadvisors.map((subadvisor, index) => (
                <div key={index} className="flex items-center my-1">
                  <img
                    src={subadvisor.avatar || avatarholder}
                    alt={subadvisor.fullname || ''}
                    className="h-6 w-6 rounded-full mr-2"
                  />
                  <span className="text-xs font-bold text-navy-700 dark:text-white">
                    {subadvisor?.fullname || 'Not Assigned Yet'}
                  </span>
                </div>
              ))
            ) : (
            <div className="text-xs font-bold text-red-500 dark:text-white">
              Not Assigned Yet
            </div>
          )}
        </div>
      );
    }
  }),
    columnHelper.accessor("progressstatus", {
      id: "progressstatus",
      header: () => (
        <p className="text-xs font-bold text-gray-600 dark:text-white">Progress</p>
      ),
      cell: (info) => (
        <div className="flex flex-col text-xs text-navy-700 dark:text-white">
          {info.getValue() || 'N/A'}
          <div className="flex items-center space-x-2 mt-1">
            <Progress value={info.row.original.progressvalue || 'N/A'} color="darkgreen" width="w-full" />
            <div className="text-xs font-bold text-green-900 dark:text-white">{info.row.original.progressvalue}%</div>
          </div>
        </div>
      ),
    }),
    
    columnHelper.accessor("deliverydate", {
      id: "deliverydate",
      // header: () => (
      //   <p className="text-xs font-bold text-gray-600 dark:text-white">E.D.D</p>
      header: () => (
        
          <div className="flex flex-col">
          <p className="text-xs font-bold text-gray-600 dark:text-white">E.D.D</p>
          <span style={{ fontSize: '6px' }} className="font-bold text-gray-600 dark:text-white">Expected Delivery Date</span>
          </div>
        ),
      cell: (info) => (
        <p className="text-xs font-simibold text-navy-700 dark:text-white">
          {moment(info.getValue(), 'YYYYMMDDHHmmss',true).format('MMM, DD YYYY')}
        </p>
      ),
    })
  ];

  const table = useReactTable({
    data: filteredData || [],
    columns,
    state: {
      sorting
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowProps: (row) => ({
      className: 'cursor-pointer',
      onClick: () => {
        // Using the title as the unique identifier for navigation
        navigate(`/project/${encodeURIComponent(row.original.id) || ''}`);
      },
      style: {
        cursor: 'pointer',
      },
    }),
  });

  if (!table) {
    return null;
  }

  return (
    <Card extra={"w-full h-full px-6 pb-6 overflow-x-auto mt-10"}>
      
      <div className="relative flex items-center justify-end pt-4">
        <div className="flex items-center space-x-4">
          <input 
            type="text" 
            placeholder="Filter invoices..." 
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="mt-2 xl:overflow-x-scroll">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-gray-100">
                {headerGroup.headers.map((header) => (
                  <th 
                    key={header.id} 
                    className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-200">
          {table.getRowModel().rows.map((row) => (
              <tr 
                key={row.id} 
                onClick={() => navigate(`/project/${row.original.id}`)}
                className={` ${'hover:bg-green-50 cursor-pointer mx-2'}`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={`px-2 py-1 text-left align-top ${cell.id === '0_subjecttitle' ? 'w-2/5' : ''}`}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {filteredData && filteredData.length === 0 && (
          <div className="text-center py-4 text-gray-500">
            No Projects found
          </div>
        )}
      </div>
      
    </Card>
  );
  }