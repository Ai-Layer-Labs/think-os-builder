import { useSelector } from 'react-redux'
import ThinkOSLogo from '@/assets/images/Think_OS_Full_Word_Mark.svg'

// ==============================|| THINK OS LOGO ||============================== //

const Logo = () => {
    const customization = useSelector((state) => state.customization)

    return (
        <div style={{ alignItems: 'center', display: 'flex', flexDirection: 'row', marginLeft: '10px' }}>
            <img
                src={ThinkOSLogo}
                alt='Think OS'
                style={{ 
                    objectFit: 'contain', 
                    height: 'auto', 
                    width: 180
                }}
            />
            <div style={{
                color: customization.isDarkMode ? '#4A4C64' : '#7a7a7a',
                fontSize: '12px',
                fontWeight: 400,
                opacity: 0.6,
                marginLeft: '12px',
                whiteSpace: 'nowrap',
                minWidth: '140px'
            }}>
                — Powered by Flowise
            </div>
        </div>
    )
}

export default Logo
