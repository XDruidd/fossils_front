import * as React from 'react';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import TabContext from '@mui/lab/TabContext';
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';
import Filter from './Components/Filter';
import { CapacityByRegion, CharacteristicsByRegion, ExportSalesAndPrice, FeedstocksAndCost, InventoriesByRegion, ProductionByRegion, SalesAndPriceByRegion, WoodPelletPlantCapacity } from './Data/DatarData';
import type IDatar from './Interfaces/IDatat';

function App() {
  const [value, setValue] = React.useState('1');

  const handleChange = (_event: React.SyntheticEvent, newValue: string) => {
    setValue(newValue);
  };

  const dataObg : IDatar[] = [CapacityByRegion, SalesAndPriceByRegion, ExportSalesAndPrice, FeedstocksAndCost, ProductionByRegion, CharacteristicsByRegion, InventoriesByRegion, WoodPelletPlantCapacity]
  const dataText : string[] = [ "Capacity by Region", "Sales and Price by Region	", "Export Sales and Price", "Feedstocks and Costs", "Production by Region", "Characteristics by Region", "Inventories by Region", "Wood Pellet Plant Capacity" ]

  return (
    <>
      <Box sx={{ width: '100%', typography: 'body1' }}>
        <TabContext value={value}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <TabList onChange={handleChange} aria-label="lab API tabs example">
              {
                dataText.map((item, index) => (
                  <Tab label={item} value={(index+1).toString()} key={index} />
                ))
              }
            </TabList>
          </Box>
          {
            dataObg.map((item, index) => (
              <TabPanel value={(index+1).toString()} key={index}>
                <Filter config={item}></Filter>
              </TabPanel>
            ))
          }
        </TabContext>
      </Box>
    </>
  )
}

export default App
