const express = require('express');
const cors = require('cors');
const http = require('http');
var fs = require('fs');
var Promise = require('promise');
var moment = require('moment-timezone');
var mysql = require('mysql');
const axios = require("axios");
const { log } = require('console');

require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3000;

var con = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "p7ZKenq3eETt2ed",
    database: "mtp",
    multipleStatements: true
  });
  // Promisify MySQL queries
  function queryDatabase(sql, params) {
    return new Promise((resolve, reject) => {
      con.query(sql, params, (error, results) => {
        if (error) reject(error);
        else resolve(results);
      });
    });
  }

app.use(cors());
app.use(express.json());

// Simple API endpoint
app.get('/', (req, res) => {
    res.json({ message: 'Hello from Node.js server!' });
});

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = require('socket.io')(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "DELETE", "UPDATE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true
    },
    transports: ['websocket', 'polling'],
});


// Track project rooms
const projectRooms = new Map();


// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('signup', (data) => {
        console.log('Signup data:', data);
        const ecode = Math.floor(100000 + Math.random() * 900000);
        queryDatabase('SELECT * FROM users WHERE email = ?', [data.email])
            .then(async (results) => {
                if (results.length > 0) {
                    console.log('Email already exists:', results);
                    return socket.emit('signup', { success: false, message: 'Email already exists' });
                }
                var fullname = '';
                var institutionid = '';
                var institutionname = '';
                var institutionlogo = '';
                queryDatabase('INSERT INTO users (role, firstname, lastname, email, password, ecode) VALUES (?, ?, ?, ?, ?, ?)', [data.role, data.firstname, data.lastname, data.email, data.password, ecode])
                    .then(async (result) => {
                        if(data.role === '1') {
                            const userDetailsQuery = `
                                INSERT INTO userstudent
                                (userid, fullname, institutionid, institutionname)
                                VALUES (?, ?, ?, ?)
                            `;
                            await queryDatabase(userDetailsQuery, [result.insertId, `${data.firstname} ${data.lastname}`, data.institutionid, data.institutionname]);
                            if(data.institutionid == '0') {
                                institutionid = '';
                                institutionname = data.institutionname;
                                institutionlogo = '';
                            }
                            else {
                                institutionid = data.institutionid;
                                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const institutionResults = await queryDatabase(institutionQuery, [data.institutionid]);
                                institutionname = institutionResults[0].fullname;
                                institutionlogo = institutionResults[0].avatar;
                            }
                            fullname = `${data.firstname} ${data.lastname}`;
                        }
                        else if(data.role === '2') {
                            const userDetailsQuery = `
                                INSERT INTO useradvisor
                                (userid, fullname, institutionid, institutionname)
                                VALUES (?, ?, ?, ?)
                            `;
                            await queryDatabase(userDetailsQuery, [result.insertId, `${data.firstname} ${data.lastname}`, data.institutionid, data.institutionname]);
                            if(data.institutionid == '0') {
                                institutionid = '';
                                institutionname = data.institutionname;
                                institutionlogo = '';
                            }
                            else {
                                institutionid = data.institutionid;
                                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const institutionResults = await queryDatabase(institutionQuery, [data.institutionid]);
                                institutionname = institutionResults[0].fullname;
                                institutionlogo = institutionResults[0].avatar;
                            }
                            fullname = `${data.firstname} ${data.lastname}`;
                        }
                        else if(data.role === '3') {
                            const userDetailsQuery = `
                                INSERT INTO userlab
                                (userid, fullname, institutionid, institutionname)
                                VALUES (?, ?, ?, ?)
                            `;
                            await queryDatabase(userDetailsQuery, [result.insertId, `${data.labname}`, data.institutionid, data.institutionname]);
                            if(data.institutionid == '0') {
                                institutionid = '';
                                institutionname = data.institutionid;
                            }
                            else {
                                institutionid = data.institutionid;
                                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const institutionResults = await queryDatabase(institutionQuery, [data.institutionid]);
                                console.log(institutionResults);
                                institutionname = institutionResults[0].fullname;
                                institutionlogo = institutionResults[0].avatar;
                            }
                            fullname = `${data.labname}`;
                        }
                        else if(data.role === '4') {
                            const userDetailsQuery = `
                                INSERT INTO userinstitution
                                (userid, fullname)
                                VALUES (?, ?)
                            `;
                            await queryDatabase(userDetailsQuery, [result.insertId, `${data.institutionname}`]);
                            institutionid = result.insertId;
                            institutionname = data.institutionname;
                            fullname = `${data.institutionname}`;
                        }
                        const roleQuery = `
                            SELECT
                            rolename
                            FROM
                            userroles
                            WHERE
                            id = ?
                        `;

                        const roleResults = await queryDatabase(roleQuery, [data.role]);
                        const rolename = roleResults[0].rolename;

                        console.log('User registered successfully:', result);
                        return socket.emit('signup', { success: true, message: 'User registered successfully', userid: result.insertId, avatar: '', role: data.role, rolename: rolename, firstname: data.firstname, lastname: data.lastname, fullname: fullname, institutionid: institutionid, institutionname: institutionname, institutionlogo: institutionlogo, email: data.email });
                    })
                    .catch((error) => {
                        console.error('Error registering user:', error);
                        return socket.emit('signup', { success: false, message: 'Error registering user' });
                    });
            })
            .catch((error) => {
                console.error('Error checking email:', error);
            })
            .finally(() => {
                
            });
    });

    socket.on('login', (data) => {
        console.log('Login data:', data);
        queryDatabase(`
            SELECT 
            u.*, 
            r.rolename as rolename
            FROM users u 
            LEFT JOIN userroles r ON u.role = r.id
            WHERE email = ?`, [data.email])
            .then(async (results) => {
                if (results.length > 0) {
                    const user = results[0];
                    if (user.password === data.password) {
                        console.log('User logged in successfully:', results);
                        const userDetails = [];
                        let institutionid = '';
                        let institutionname = '';
                        let institutionlogo = '';
                        let researchlabid = '';
                        let researchlabname = '';
                        let researchlablogo = '';
                        if(user.role == '1') {
                            const userDetailsQuery = `
                                SELECT
                                *
                                FROM
                                userstudent
                                WHERE
                                userid = ?
                            `;
                            const userDetailsResult = await queryDatabase(userDetailsQuery, [user.id]);
                            userDetails.push(userDetailsResult[0]);
                            console.log('User details:', userDetails);

                            if(userDetails[0].institutionid == '0') {
                                institutionid = '';
                                institutionname = userDetails[0].institutionname;
                                institutionlogo = '';
                            }
                            else {
                                institutionid = userDetails[0].institutionid;
                                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const institutionResults = await queryDatabase(institutionQuery, [userDetails[0].institutionid]);
                                institutionname = institutionResults[0].fullname;
                                institutionlogo = institutionResults[0].avatar;
                            }


                            if(userDetails[0].researchlabid == '0') {
                                researchlabid = '';
                                researchlabname = userDetails[0].researchlabname;
                                researchlablogo = '';
                            }
                            else {
                                researchlabid = userDetails[0].researchlabid;
                                const researchlabQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userlab ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const researchlabResults = await queryDatabase(researchlabQuery, [userDetails[0].researchlabid]);
                                researchlabname = researchlabResults[0].fullname;
                                researchlablogo = researchlabResults[0].avatar;
                            }


                            return socket.emit('login', { success: true, message: 'User logged in successfully',
                                userid: user.id,
                                avatar: user.avatar,
                                role: user.role,
                                rolename: user.rolename,
                                firstname: user.firstname,
                                lastname: user.lastname,
                                email: user.email,
                                fullname: userDetails[0].fullname,
                                mobile: userDetails[0].mobile,
                                institutionid: institutionid,
                                institutionname: institutionname,
                                institutionlogo: institutionlogo,
                                facultyid: userDetails[0].facultyid,
                                facultyname: userDetails[0].facultyname,
                                researchlabid: researchlabid,
                                researchlabname: researchlabname,
                                researchlablogo: researchlablogo,
                                program: userDetails[0].program,
                                advisorid: userDetails[0].advisorid,
                                advisorname: userDetails[0].advisorname,
                                advisoremail: userDetails[0].advisoremail,
                                enrolldate: userDetails[0].enrolldate,
                                graduationdate: userDetails[0].graduationdate,
                                researchfield: userDetails[0].researchfield,
                                degree: userDetails[0].degree,
                                everify: userDetails[0].everify,
                                issuspend: userDetails[0].issuspend
                            });
                        }
                        else if(user.role == '2') {
                            const userDetailsQuery = `
                                    SELECT
                                    *
                                    FROM
                                    useradvisor
                                    WHERE
                                    userid = ?
                            `;
                            const userDetailsResult = await queryDatabase(userDetailsQuery, [user.id]);
                            userDetails.push(userDetailsResult[0]);
                            console.log('User details:', userDetails);

                            if(userDetails[0].institutionid == '0') {
                                institutionid = '';
                                institutionname = userDetails[0].institutionname;
                                institutionlogo = '';
                            }
                            else {
                                institutionid = userDetails[0].institutionid;
                                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const institutionResults = await queryDatabase(institutionQuery, [userDetails[0].institutionid]);
                                institutionname = institutionResults[0].fullname;
                                institutionlogo = institutionResults[0].avatar;
                            }

                            if(userDetails[0].researchlabid == '0' || userDetails[0].researchlabid == null) {
                                researchlabid = '';
                                researchlabname = userDetails[0].researchlabname;
                                researchlablogo = '';
                            }
                            else {
                                researchlabid = userDetails[0].researchlabid;
                                const researchlabQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userlab ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const researchlabResults = await queryDatabase(researchlabQuery, [userDetails[0].researchlabid]);
                                console.log('researchlabResults', researchlabResults);
                                researchlabname = researchlabResults[0].fullname || '';
                                researchlablogo = researchlabResults[0].avatar || '';
                            }

                            return socket.emit('login', { success: true, message: 'User logged in successfully', 
                                role: results[0].role, 
                                rolename: results[0].rolename, 
                                userid: results[0].id,
                                firstname: results[0].firstname, 
                                lastname: results[0].lastname, 
                                email: results[0].email, 
                                title: results[0].title,
                                fullname: userDetails[0].fullname, 
                                avatar: results[0].avatar,
                                mobile: userDetails[0].mobile, 
                                institutionid: userDetails[0].institutionid, 
                                institutionname: institutionname, 
                                institutionlogo: institutionlogo,
                                facultyid: userDetails[0].facultyid, 
                                facultyname: userDetails[0].facultyname, 
                                researchlabid: researchlabid, 
                                researchlabname: researchlabname,
                                researchlablogo: researchlablogo,
                                researchfield: userDetails[0].researchfield,
                                degree: userDetails[0].degree,
                                everify: userDetails[0].everify, 
                                issuspend: userDetails[0].issuspend 
                            });
                            
                        }
                        else if(user.role == '3') {
                            const userDetailsQuery = `
                                SELECT
                                *
                                FROM
                                userlab
                                WHERE
                                userid = ?
                            `;
                            const userDetailsResult = await queryDatabase(userDetailsQuery, [user.id]);
                            userDetails.push(userDetailsResult[0]);
                            console.log('User details:', userDetails);
                            
                            if(userDetails[0].institutionid == '0') {
                                institutionid = '';
                                institutionname = userDetails[0].institutionname;
                                institutionlogo = '';
                            }
                            else {
                                institutionid = userDetails[0].institutionid;
                                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                                const institutionResults = await queryDatabase(institutionQuery, [userDetails[0].institutionid]);
                                institutionname = institutionResults[0].fullname;
                                institutionlogo = institutionResults[0].avatar;
                            }

                            return socket.emit('login', { success: true, message: 'User logged in successfully', 
                                avatar: results[0].avatar,    
                                role: results[0].role, 
                                rolename: results[0].rolename, 
                                userid: results[0].id,
                                firstname: results[0].firstname, 
                                lastname: results[0].lastname, 
                                email: results[0].email, 
                                fullname: userDetails[0].fullname, 
                                mobile: userDetails[0].mobile, 
                                website: userDetails[0].website, 
                                linkedin: userDetails[0].linkedin,
                                institutionid: institutionid, 
                                institutionname: institutionname, 
                                institutionlogo: institutionlogo,
                                facultyid: userDetails[0].facultyid, 
                                facultyname: userDetails[0].facultyname, 
                                affiliatedmembers: userDetails[0].affiliatedmembers,
                                phdstudents: userDetails[0].phdstudents,
                                researchfield: userDetails[0].researchfield,
                                countryid: userDetails[0].countryid,
                                cityid: userDetails[0].cityid,
                                address: userDetails[0].address,
                                everify: userDetails[0].everify, 
                                issuspend: userDetails[0].issuspend 
                            });
                        }
                        else if(user.role == '4') {
                            const userDetailsQuery = `
                                SELECT
                                *
                                FROM
                                userinstitution
                                WHERE
                                userid = ?
                            `;
                            const userDetailsResult = await queryDatabase(userDetailsQuery, [user.id]);
                            userDetails.push(userDetailsResult[0]);
                            console.log('User details:', userDetails);
                            return socket.emit('login', { success: true, message: 'User logged in successfully', 
                                avatar: results[0].avatar,    
                                role: results[0].role, 
                                rolename: results[0].rolename, 
                                userid: results[0].id,
                                firstname: results[0].firstname, 
                                lastname: results[0].lastname, 
                                email: results[0].email, 
                                institutiontype: results[0].institutiontype,
                                fullname: userDetails[0].fullname, 
                                mobile: userDetails[0].mobile, 
                                numberofresearchlabs: userDetails[0].numberofresearchlabs,
                                fulltimeprofessors: userDetails[0].fulltimeprofessors,
                                parttimeprofessors: userDetails[0].parttimeprofessors,
                                phdstudents: userDetails[0].phdstudents,
                                mastersstudents: userDetails[0].mastersstudents,
                                bachelorstudents: userDetails[0].bachelorstudents,
                                numberoffaculty: userDetails[0].numberoffaculty,
                                website: userDetails[0].website, 
                                linkedin: userDetails[0].linkedin,
                                countryid: userDetails[0].countryid,
                                cityid: userDetails[0].cityid,
                                address: userDetails[0].address,
                                everify: userDetails[0].everify, 
                                issuspend: userDetails[0].issuspend 
                            });
                        }
                    } else {
                        console.log('Invalid credentials');
                        return socket.emit('login', { success: false, message: 'Wrong password' });
                    }
                } else {
                    console.log('Invalid credentials');
                    return socket.emit('login', { success: false, message: 'Email not found' });
                }
            })
            .catch((error) => {
                console.error('Error logging in:', error);
                return socket.emit('login', { success: false, message: 'Error logging in' });
            })
            .finally(() => {
                
            });
    });



    socket.on('updateinstitution', (data) => {
        queryDatabase(`UPDATE users SET 
            firstname = ?, lastname = ? WHERE id = ?`, [
            data.firstname, data.lastname, data.id
        ])
            .then((results) => {
                queryDatabase(`UPDATE userinstitution SET 
                    mobile = ?, fullname = ?, institutiontype = ?, website = ?, linkedin = ?,
                    numberofresearchlabs = ?, fulltimeprofessors = ?, parttimeprofessors = ?,
                    phdstudents = ?, mastersstudents = ?, bachelorstudents = ?, numberoffaculty = ?,
                    countryid = ?, cityid = ?, address = ?
                    WHERE userid = ?`, [
                    data.mobile,
                    data.fullname, data.institutiontype, data.website, data.linkedin,
                    data.numberofresearchlabs, data.fulltimeprofessors, data.parttimeprofessors,
                    data.phdstudents, data.mastersstudents, data.bachelorstudents, data.numberoffaculty,
                    data.countryid, data.cityid, data.address, data.id
                ])
                    .then((results) => {
                        // console.log('Institution updated successfully',data.data);
                        return socket.emit('updateinstitution', { 
                            success: true, 
                            message: 'Institution updated successfully',
                            data: data
                        });

                        
                        
                    })
                    .catch((error) => {
                        console.error('Error updating institution:', error);
                        return socket.emit('updateinstitution', { 
                            success: false, 
                            message: 'Error updating institution',
                            error: error.message
                        });
                    });
            })
            .catch((error) => {
                console.error('Error updating institution:', error);
                return socket.emit('updateinstitution', { 
                    success: false, 
                    message: 'Error updating institution',
                    error: error.message
                });
            });
    });


    socket.on('updatelab', (data) => {
        // console.log(data);
        queryDatabase(`UPDATE users SET 
            firstname = ?, lastname = ? WHERE id = ?`, [
            data.firstname, data.lastname, data.id
        ])
            .then((results) => {
                queryDatabase(`UPDATE userlab SET 
                    mobile = ?, fullname = ?, website = ?, linkedin = ?,
                    facultyname = ?,
                    affiliatedmembers = ?, phdstudents = ?, researchfield = ?,
                    countryid = ?, cityid = ?, address = ?
                    WHERE userid = ?`, [
                    data.mobile,
                    data.fullname, data.website, data.linkedin, data.facultyname,
                    data.affiliatedmembers, data.phdstudents, data.researchfield,
                    data.countryid, data.cityid, data.address, data.id
                ])
                    .then((results) => {
                        // console.log('Institution updated successfully',data.data);
                        return socket.emit('labupdated', { 
                            success: true, 
                            message: 'Laboratory updated successfully',
                            data: data
                        });

                        
                        
                    })
                    .catch((error) => {
                        console.error('Error updating laboratory:', error);
                        return socket.emit('labupdated', { 
                            success: false, 
                            message: 'Error updating laboratory',
                            error: error.message
                        });
                    });
            })
            .catch((error) => {
                console.error('Error updating laboratory:', error);
                return socket.emit('labupdated', { 
                    success: false, 
                    message: 'Error updating laboratory',
                    error: error.message
                });
            });
    });

    socket.on('updateStudent', (data) => {
        // console.log(data);
        queryDatabase(`UPDATE users SET 
            firstname = ?, lastname = ? WHERE id = ?`, [
            data.firstname, data.lastname, data.id
        ])
            .then((results) => {
                queryDatabase(`UPDATE userstudent SET 
                    mobile = ?, fullname = ?, degree = ?,
                    facultyname = ?, researchfield = ?, researchlabid = ?, researchlabname = ?
                    WHERE userid = ?`, [
                    data.mobile,
                    data.firstname + ' ' + data.lastname, data.degree, data.facultyname,
                    data.researchfield, data.researchlabid, data.researchlabname,
                    data.id
                ])
                    .then((results) => {
                        // console.log('Institution updated successfully',data.data);
                        return socket.emit('studentupdated', { 
                            success: true, 
                            message: "Student's profile updated successfully",
                            data: data
                        });

                        
                        
                    })
                    .catch((error) => {
                        console.error('Error updating institution:', error);
                        return socket.emit('studentupdated', { 
                            success: false, 
                            message: 'Error updating student',
                            error: error.message
                        });
                    });
            })
            .catch((error) => {
                console.error('Error updating institution:', error);
                return socket.emit('studentupdated', { 
                    success: false, 
                    message: 'Error updating student',
                    error: error.message
                });
            });
    });


    socket.on('updateadvisor', (data) => {
        // console.log(data);
        queryDatabase(`UPDATE users SET 
            firstname = ?, lastname = ? WHERE id = ?`, [
            data.firstname, data.lastname, data.id
        ])

        
            .then((results) => {
                queryDatabase(`UPDATE useradvisor SET 
                    title = ?, mobile = ?, fullname = ?,
                    facultyname = ?, researchlabid = ?, researchlabname = ?, researchfield = ?
                    WHERE userid = ?`, [
                    data.title, data.mobile,
                    data.firstname + ' ' + data.lastname, data.facultyname, data.researchlabid, data.researchlabname, data.researchfield, data.id
                ])
                    .then((results) => {
                        // console.log('Institution updated successfully',data.data);
                        socket.emit('advisorupdated', { 
                            success: true, 
                            message: 'Institution updated successfully',
                            data: data
                        });
                        socket.emit('advisorupdatedGeneral', { 
                            success: true, 
                            message: 'Institution updated successfully',
                            data: data
                        });

                        
                        
                    })
                    .catch((error) => {
                        console.error('Error updating institution:', error);
                        return socket.emit('advisorupdated', { 
                            success: false, 
                            message: 'Error updating institution',
                            error: error.message
                        });
                    });
            })
            .catch((error) => {
                console.error('Error updating institution:', error);
                return socket.emit('advisorupdated', { 
                    success: false, 
                    message: 'Error updating institution',
                    error: error.message
                });
            });
    });




    socket.on('uploadUserAvatar', async (data) => {
        try {
            // console.log(data);
            await queryDatabase(`UPDATE users SET 
                avatar = ?
                WHERE id = ?`, [
                data.avatar, data.userId
            ]);

            if (data.role === '1') {
                await queryDatabase(`UPDATE userstudent SET 
                    avatar = ?
                    WHERE userid = ?`, [
                    data.avatar, data.userId
                ]);
            }
            else if(data.role === '2') {
                await queryDatabase(`UPDATE useradvisor SET 
                    avatar = ?
                    WHERE userid = ?`, [
                    data.avatar, data.userId
                ]);
            }
            else if(data.role === '3') {
                await queryDatabase(`UPDATE userlab SET 
                    avatar = ?
                    WHERE userid = ?`, [
                    data.avatar, data.userId
                ]);
            }
            else if(data.role === '4') {
                await queryDatabase(`UPDATE userinstitution SET 
                    avatar = ?
                    WHERE userid = ?`, [
                    data.avatar, data.userId
                ]);
            }
    
            socket.emit('userAvatarUploaded', { 
                success: true, 
                message: 'Avatar updated successfully',
                data: {
                    avatar: data.avatar,
                    userId: data.userId
                }
            });

            socket.emit('userHeaderAvatarUploaded', { 
                success: true, 
                message: 'Avatar updated successfully',
                data: {
                    avatar: data.avatar,
                    userId: data.userId
                }
            });
            socket.emit('userGeneralAvatarUploaded', { 
                success: true, 
                message: 'Avatar updated successfully',
                data: {
                    avatar: data.avatar,
                    userId: data.userId
                }
            });
    
        } catch (error) {
            console.error('Error uploading avatar:', error);
            socket.emit('userAvatarUploaded', {
                success: false,
                message: 'Error uploading avatar',
                error: error.message
            });
        }
    });



    socket.on('institutions', () => {
        queryDatabase('SELECT userid,fullname FROM userinstitution')
            .then((results) => {
                return socket.emit('institutions', results);
            })
            .catch((error) => {
                console.error('Error getting institutions:', error);
                return socket.emit('institutions', []);
            });
    });

    socket.on('getlabs', () => {
        queryDatabase('SELECT userid,fullname FROM userlab')
            .then((results) => {
                // console.log("results",results);
                return socket.emit('labslist', results);
            })
            .catch((error) => {
                console.error('Error getting labs:', error);
                return socket.emit('labslist', []);
            });
    });

    socket.on('institutionByID', (data) => {
        const { institutionid } = data;
        console.log("institutionid", institutionid);
        queryDatabase('SELECT userid,fullname,avatar FROM userinstitution where userid = ?', [institutionid])
            .then((results) => {
                console.log("results institution",results);
                return socket.emit('institutionByID', results);
            })
            .catch((error) => {
                console.error('Error getting institutions:', error);
                return socket.emit('institutionByID', []);
            });
    });

    socket.on('labByID', (data) => {
        const { labid } = data;
        console.log("labid", labid);
        queryDatabase('SELECT userid,fullname,avatar FROM userlab where userid = ?', [labid])
            .then((results) => {
                console.log("results lab",results);
                return socket.emit('labslist', results);
            })
            .catch((error) => {
                console.error('Error getting labs:', error);
                return socket.emit('labslist', []);
            });
    });



    socket.on('getinstitutionStats', (data) => {
        const { institutionid } = data;
        console.log("institutionid", institutionid);
        queryDatabase(`
            SELECT 
                ins.userid,
                COALESCE(count(adv.id), 0) AS countAdvisors,
                COALESCE(count(stud.id), 0) AS countStudents,
                COALESCE(count(lab.id), 0) AS countLabs
            FROM
                userinstitution ins
            LEFT JOIN
                useradvisor adv ON ins.userid = adv.institutionid
            LEFT JOIN
                userstudent stud ON ins.userid = stud.institutionid
            LEFT JOIN
                userlab lab ON ins.userid = lab.institutionid
            WHERE
                ins.userid = ?`, [institutionid])
            .then((results) => {
                console.log("results INSTITUTION",results);
                return socket.emit('institutionStatsByID', results);
            })
            .catch((error) => {
                console.error('Error getting institutions:', error);
                return socket.emit('institutionStatsByID', []);
            });
    });


    socket.on('getlabStats', (data) => {
        const { labid } = data;
        console.log("labid", labid);
        queryDatabase(`
            SELECT 
                lab.userid,
                COALESCE(count(adv.id), 0) AS countAdvisors,
                COALESCE(count(stud.id), 0) AS countStudents
            FROM
                userlab lab
            LEFT JOIN
                useradvisor adv ON lab.userid = adv.researchlabid
            LEFT JOIN
                userstudent stud ON lab.userid = stud.researchlabid
            WHERE
                lab.userid = ?`, [labid])
            .then((results) => {
                console.log("results LABBBBBBB",results);
                return socket.emit('labStatsByID', results);
            })
            .catch((error) => {
                console.error('Error getting institutions:', error);
                return socket.emit('labStatsByID', []);
            });
    });




    socket.on('getadvisors', () => {
        queryDatabase(`SELECT 
            ad.userid,
            ad.fullname,
            ad.avatar,
            us.email
            FROM useradvisor ad
            LEFT JOIN users us ON ad.userid = us.id`)
            .then((results) => {
                console.log("advisors listttttt",results);
                return socket.emit('advisorslist', results);
            })
            .catch((error) => {
                console.error('Error getting advisors:', error);
                return socket.emit('advisorslist', []);
            });
    });

    



    socket.on('getResearchlabByUserId', (data) => {
        const { labid } = data;
        console.log("labid",labid);
        if (labid) {
            queryDatabase(`SELECT 
                ul.fullname, 
                ul.avatar 
                FROM userlab ul 
                WHERE ul.userid = ?`, [labid])
                .then((results) => {
                    if (results.length > 0) {
                        console.log("results11111",results);
                        const { fullname, avatar } = results[0];
                        socket.emit('researchlabdetails', { fullname, avatar });
                        socket.emit('researchlabdetailsGeneral', { fullname, avatar });
                    } else {
                        socket.emit('researchlabdetails', { fullname: '', avatar: '' });
                        socket.emit('researchlabdetailsGeneral', { fullname: '', avatar: '' });
                    }
                })
                .catch((error) => {
                    console.error('Error getting researchlab:', error);
                    return socket.emit('researchlab', { fullname: '', avatar: '' });
                });
        }
    });

    socket.on('getadvisortitles', () => {
        queryDatabase('SELECT id,title FROM advisortitles')
            .then((results) => {
                // console.log("advisortitles",results);
                return socket.emit('advisortitleslist', results);
            })
            .catch((error) => {
                console.error('Error getting labs:', error);
                return socket.emit('advisortitleslist', []);
            });
    });







    socket.on('getProjectTypes', (data) => {
        const { degree } = data;
        console.log("degree",degree);
        queryDatabase('SELECT id,name,shortname FROM projecttypes WHERE degreeid = ?', [degree])
            .then((results) => {
                console.log("projecttypes",results);
                return socket.emit('projecttypeslist', results);
            })
            .catch((error) => {
                console.error('Error getting project types:', error);
                return socket.emit('projecttypeslist', []);
            });
    });

    socket.on('getSubProjectTypes', (data) => {
        const { projecttype } = data;
        console.log("projecttype",projecttype);
        queryDatabase('SELECT id,name FROM projectsubtypes WHERE projecttypeid = ?', [projecttype])
            .then((results) => {
                console.log("projectsubtypes",results);
                return socket.emit('projectsubtypeslist', results);
            })
            .catch((error) => {
                console.error('Error getting project subtypes:', error);
                return socket.emit('projectsubtypeslist', []);
            });
    });
    socket.on('getProjectTypeName', (data) => {
        const { projecttype } = data;
        console.log("projecttype1111111111111111111111111111",projecttype);
        queryDatabase('SELECT name FROM projecttypes WHERE id = ?', [projecttype])
            .then((results) => {
                console.log("projecttypes",results);
                return socket.emit('projecttypename', results);
            })
            .catch((error) => {
                console.error('Error getting project types:', error);
                return socket.emit('projecttypename', []);
            });
    });



    socket.on('getinstitutionProjects', async (data) => {
        const { myid } = data;
        console.log("userid", myid);
    
        try {
            // 1. Fetch projects with advisor info (if exists)
            const results = await queryDatabase(`
                SELECT p.*,
                COALESCE(pt.name, '') AS projecttypename,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN pa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,
                
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN psa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                INNER JOIN userstudent us ON p.studentid = us.userid
                WHERE us.institutionid = ?
                ORDER BY p.id DESC
            `, [myid]);

            console.log("resultsssssssssssssssssssssssssssssss11111",results);
            if (results.length > 0) {
                results.forEach(project => {
                    project.advisors = project.advisors ? JSON.parse(project.advisors) : [];
                    project.subadvisors = project.subadvisors ? JSON.parse(project.subadvisors) : [];
                });
            }
            socket.emit('institutionprojectslist', results);
        } catch (error) {
            console.error('Error fetching student projects:', error);
            socket.emit('institutionprojectslist', []);
        }
    });

    socket.on('getlabProjects', async (data) => {
        const { myid } = data;
        console.log("userid", myid);
    
        try {
            // 1. Fetch projects with advisor info (if exists)
            const results = await queryDatabase(`
                SELECT p.*,
                COALESCE(pt.name, '') AS projecttypename,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN pa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,
                
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN psa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                INNER JOIN userstudent us ON p.studentid = us.userid
                WHERE us.researchlabid = ?
                ORDER BY p.id DESC
            `, [myid]);

            console.log("resultsssssssssssssssssssssssssssssss11111",results);
            if (results.length > 0) {
                results.forEach(project => {
                    project.advisors = project.advisors ? JSON.parse(project.advisors) : [];
                    project.subadvisors = project.subadvisors ? JSON.parse(project.subadvisors) : [];
                });
            }
            socket.emit('labprojectslist', results);
        } catch (error) {
            console.error('Error fetching student projects:', error);
            socket.emit('labprojectslist', []);
        }
    });


    socket.on('getadvisorProjects', async (data) => {
        const { userid } = data;
        console.log("Fetching projects for advisor:", userid);
    
        try {
            const results = await queryDatabase(`
                SELECT DISTINCT p.*,
                COALESCE(pt.name, '') AS projecttypename,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN pa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,
                
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN psa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p 
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                WHERE EXISTS (
                    SELECT 1 FROM projectadvisors pa 
                    WHERE pa.projectid = p.id AND pa.advisorid = ?
                ) OR EXISTS (
                    SELECT 1 FROM projectsubadvisors psa 
                    WHERE psa.projectid = p.id AND psa.advisorid = ?
                )
                ORDER BY p.id DESC
            `, [userid, userid]);
    
            if (results.length > 0) {
                results.forEach(project => {
                    project.advisors = project.advisors ? JSON.parse(project.advisors) : [];
                    project.subadvisors = project.subadvisors ? JSON.parse(project.subadvisors) : [];
                });
            }
            
            console.log("Projects found:", results);
            socket.emit('advisorprojectslist', results);
        } catch (error) {
            console.error('Error fetching advisor projects:', error);
            socket.emit('error', {
                message: 'Failed to fetch advisor projects',
                details: error.message
            });
        }
    });


    socket.on('getStudentProjects', async (data) => {
        const { userid } = data;
        // console.log("userid", userid);
    
        try {
            // 1. Fetch projects with advisor info (if exists)
            const results = await queryDatabase(`
                SELECT p.*,
                COALESCE(pt.name, '') AS projecttypename,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN pa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,
                 
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN psa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p 
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                WHERE p.studentid = ? order by p.id desc
            `, [userid]);

            console.log("resultsssssssssssssssssssssssssssssss",results);
            if (results.length > 0) {
                results.forEach(project => {
                    project.advisors = project.advisors ? JSON.parse(project.advisors) : [];
                    project.subadvisors = project.subadvisors ? JSON.parse(project.subadvisors) : [];
                });
            }
            socket.emit('studentprojectslist', results);
        } catch (error) {
            console.error('Error fetching student projects:', error);
            socket.emit('studentprojectslist', []);
        }
    });




    socket.on('getProjectDetailsById', async (data) => {
        const { projectId } = data;
        console.log("projectid1", projectId);
    
        try {
            // 1. Fetch projects with advisor info (if exists)
            const results = await queryDatabase(`
                SELECT p.*, 
                    COALESCE(ad.fullname, '') AS advisorname,
                    COALESCE(ad.avatar, '') AS advisorimage,
                    COALESCE(ad.userid, '') AS advisorid
                FROM userprojects p 
                LEFT JOIN useradvisor ad ON p.advisorid = ad.userid 
                WHERE p.id = ?
            `, [projectId]);
    
            // 2. Extract and clean subadvisor IDs (handle commas, spaces, nulls)
            const allSubadvisorIds = results
                .filter(p => p.subadvisorid) // Only projects with subadvisorid
                .map(p => 
                    p.subadvisorid.split(',') // Split into array
                    .map(id => id.trim()) // Trim whitespace
                    .filter(id => id !== '') // Remove empty strings
                )
                .flat(); // Flatten into single array
    
            // 3. Fetch subadvisors in a single query (if any exist)
            let subadvisorMap = new Map();
            if (allSubadvisorIds.length > 0) {
                // Use parameterized query to avoid SQL injection
                const placeholders = allSubadvisorIds.map(() => '?').join(',');
                const subadvisorsResult = await queryDatabase(`
                    SELECT userid, fullname, avatar 
                    FROM useradvisor 
                    WHERE userid IN (${placeholders})
                `, allSubadvisorIds);
    
                // Create a Map for O(1) lookups
                subadvisorsResult.forEach(subadvisor => {
                    subadvisorMap.set(String(subadvisor.userid), { // Ensure ID is a string
                        id: subadvisor.userid,
                        name: subadvisor.fullname,
                        image: subadvisor.avatar
                    });
                });
            }
    
            // 4. Process each project
            const processedResults = results.map(project => {
                // Format advisor
                const advisor = {
                    name: project.advisorname,
                    image: project.advisorimage,
                    id: project.advisorid
                };
    
                // Format subadvisors (only if subadvisorid exists and is valid)
                let subadvisors = [];
                if (project.subadvisorid) {
                    subadvisors = project.subadvisorid
                        .split(',')
                        .map(id => id.trim())
                        .filter(id => id !== '')
                        .map(id => subadvisorMap.get(id)) // Lookup in Map
                        .filter(Boolean); // Remove undefined entries
                }
    
                return {
                    ...project, // Original fields
                    advisor,
                    subadvisors
                };
            });
    
            socket.emit('projectdetails', processedResults[0]);
        } catch (error) {
            console.error('Error fetching student projects:', error);
            socket.emit('projectdetails', []);
        }
    });



    socket.on('getprojectdetails', (data) => {
        const { projectId } = data;
        console.log("projectid2", projectId);
    
        queryDatabase(`
            SELECT 
                p.*,
                COALESCE(ps.researchlabid, '') AS studentresearchlabid,
                COALESCE(ps.institutionid, '') AS studentinstitutionid,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN pa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,
                 
                (
                    SELECT JSON_ARRAYAGG(
                        CASE 
                            WHEN psa.advisorid != '0' THEN 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE 
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
            FROM 
                userprojects p
                LEFT JOIN userstudent ps ON p.studentid = ps.userid
            WHERE 
                p.id = ?`, [projectId])
            .then((results) => {
                // Parse the JSON strings to actual arrays
                results[0].advisors = results[0].advisors ? JSON.parse(results[0].advisors) : [];
                results[0].subadvisors = results[0].subadvisors ? JSON.parse(results[0].subadvisors) : [];
                console.log("project details", results);
                socket.emit('projectdetails', results[0]); // Uncommented this line
            })
            .catch((error) => {
                console.error('Error fetching project details:', error);
                socket.emit('projectdetails', { error: "Failed to fetch project details" });
            });
    });


    socket.on('getprojectchapters', (data) => {
        const { projectId } = data;
        console.log("projectid3", projectId);
        
        queryDatabase(`SELECT * FROM userprojectchapters WHERE projectid = ?`, [projectId])
            .then((results) => {
                console.log("chapters fetched successfully:", results);
                socket.emit('projectchapters', results);
            })
            .catch((error) => {
                console.error('Error fetching chapters:', error);
            });
    });

    socket.on('getprojectchaptersafterdelete', (data) => {
        const { projectId, chapterid } = data;
        console.log("projectid3", projectId);
        
        queryDatabase(`SELECT * FROM userprojectchapters WHERE projectid = ?`, [projectId])
            .then((results) => {
                console.log("chapters fetched successfully:", results);
                io.to(`Project-${projectId}`).emit('projectchaptersafterdelete', results);
                io.to(`Chapter-${chapterid}`).emit('projectchaptersafterdeleteChapterusers', results);
            })
            .catch((error) => {
                console.error('Error fetching chapters:', error);
            });
    });

    socket.on('getprojectchaptersonadd', (data) => {
        const { projectId } = data;
        console.log("projectid4", projectId);
        
        queryDatabase(`SELECT * FROM userprojectchapters WHERE projectid = ?`, [projectId])
            .then((results) => {
                console.log("chapters fetched successfully:", results);
                io.to(`Project-${projectId}`).emit('projectchaptersonadd', results);
            })
            .catch((error) => {
                console.error('Error fetching chapters:', error);
            });
    });

    socket.on('getprojectchapterdetails', (data) => {
        const { chapterid } = data;
        console.log("chapterid1", chapterid);
        
        queryDatabase(`SELECT * FROM userprojectchapterdetails WHERE chapterid = ?`, [chapterid])
            .then((results) => {
                console.log("chapter details fetched successfully:", results);
                socket.emit('projectchapterdetailsresult', results);
            })
            .catch((error) => {
                console.error('Error fetching chapter details:', error);
            });
    });


    socket.on('addprojectchapterdetails', (data) => {
        const { chapterid, title, sort } = data;
        console.log("chapterid2", chapterid, "title", title, "sort", sort);
        
        queryDatabase('INSERT INTO userprojectchapterdetails (chapterid, title, sort, lastUpdate) VALUES (?, ?, ?, ?)', [chapterid, title, sort, moment().format('YYYYMMDDHHmmss')])
            .then((results) => {
                console.log("project chapter details added successfully:", results);
                return io.to(`Chapter-${chapterid}`).emit('addprojectchapterdetailsresult', { success: true, message: 'Project chapter details added successfully', id: results.insertId, chapterid: chapterid, title: title, sort: sort, lastUpdate: moment().format('YYYYMMDDHHmmss') });
            })
            .catch((error) => {
                console.error('Error adding project chapter details:', error);
                return socket.emit('addprojectchapterdetailsresult', { success: false, message: 'Error adding project chapter details' });
            });
    });

    socket.on('deleteprojectchapterdetails', (data) => {
        const { detailid } = data;
        console.log("detailid", detailid);
        
        queryDatabase('DELETE FROM userprojectchapterdetails WHERE id = ?', [detailid])
            .then((results) => {
                console.log("project chapter details deleted successfully:", results);
                return socket.emit('deleteprojectchapterdetailsresult', { success: true, message: 'Project chapter details deleted successfully', id: detailid });
            })
            .catch((error) => {
                console.error('Error deleting project chapter details:', error);
                return socket.emit('deleteprojectchapterdetailsresult', { success: false, message: 'Error deleting project chapter details' });
            });
    });

    socket.on('updateprojectchapterdetails', (data) => {
      const { detailid, title } = data;
      console.log("detailid", detailid, "title", title);
      
      queryDatabase('UPDATE userprojectchapterdetails SET title = ?, lastUpdate = ? WHERE id = ?', [title, moment().format('YYYYMMDDHHmmss'), detailid])
        .then((results) => {
          console.log("project chapter details updated successfully:", results);
          return socket.emit('updateprojectchapterdetailsresult', { success: true, message: 'Project chapter details updated successfully', id: detailid, title: title, lastUpdate: moment().format('YYYYMMDDHHmmss') });
        })
        .catch((error) => {
          console.error('Error updating project chapter details:', error);
          return socket.emit('updateprojectchapterdetailsresult', { success: false, message: 'Error updating project chapter details' });
        });
    });

    socket.on('updateprojectdetailskeywords', (data) => {
        const { projectid, keywords } = data;
        console.log("projectid", projectid, "keywords", keywords);
        
        queryDatabase('UPDATE userprojects SET keywords = ? WHERE id = ?', [keywords, projectid])
            .then((results) => {
                console.log("project details updated successfully:", results);
                return socket.emit('updateprojectdetailskeywordsresult', { success: true, message: 'Project details updated successfully', id: projectid, keywords: keywords });
            })
            .catch((error) => {
                console.error('Error updating project details:', error);
                return socket.emit('updateprojectdetailskeywordsresult', { success: false, message: 'Error updating project details' });
            });
    });

    socket.on('createnewproject', (data, projecttypename) => {
        const { userid, subjecttitle, progressstatus, progressvalue, projecttype, subprojecttype, degree, chapters, numberofarticles } = data;
        console.log("projecttypenameeeeeeeeeeeeeeeeeeeeeee", projecttypename);
        console.log("dataaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",data);

        let finalnumberofarticles;
        if(projecttype === '4' && subprojecttype==='2') {
            finalnumberofarticles = numberofarticles;
        } else {
            finalnumberofarticles = '1';
        }
        console.log("finalnumberofarticles",finalnumberofarticles);
        const currentdatetime = moment().format('YYYYMMDDHHmmss');
        const enrolldate = moment().format('YYYYMMDDHHmmss');
        const masterdeliverydate = moment().add(2, 'year').format('YYYYMMDDHHmmss');
        const phdeliverydate = moment().add(3, 'year').format('YYYYMMDDHHmmss');
        
        queryDatabase(`INSERT INTO userprojects 
            (
            studentid, 
            subjecttitle, 
            progressstatus, 
            progressvalue, 
            projecttype, 
            subprojecttype,
            numberofarticles, 
            degree, 
            enrolldate, 
            deliverydate,
            lastupdate, 
            date) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                userid, 
                subjecttitle, 
                progressstatus, 
                progressvalue, 
                projecttype, 
                subprojecttype, 
                numberofarticles, 
                degree, 
                enrolldate, 
                degree === '1' ? masterdeliverydate : phdeliverydate,
                currentdatetime,
                currentdatetime
                ])
            .then((results) => {
                console.log("project created successfully:", results);

                if(subprojecttype === '2' && numberofarticles > 0) {
                    chapters.forEach((chapter, index) => {
                        queryDatabase(`INSERT INTO userprojectchapters (projectid, title, sort, date) VALUES (?, ?, ?, ?)`, [results.insertId, chapter.title, chapter.id, currentdatetime])
                            .then((results1) => {
                              console.log("chapter created successfully:", results1);
                              ['Introduction','Literature Review','Methodology','Results','Discussion','Conclusion','Bibliography'].forEach((title) => {
                                insertUserProjectChapterDetails(results1.insertId, title);
                              });
                            })
                            .catch((error) => {
                                console.error('Error creating chapter:', error);
                            });
                    });
                    return socket.emit('createnewprojectsuccess', { success: true, message: 'Project created successfully', project: { ...data, projecttypename, id: results.insertId, deliverydate: degree === '1' ? masterdeliverydate : phdeliverydate } });
                }
                else {
                    queryDatabase(`INSERT INTO userprojectchapters (projectid, title, sort, date) VALUES (?, ?, ?, ?)`, [results.insertId, '', '1', currentdatetime])
                        .then((results1) => {
                            console.log("chapters created successfully:", results1);
                            ['Introduction','Literature Review','Methodology','Results','Discussion','Conclusion','Bibliography'].forEach((title) => {
                                insertUserProjectChapterDetails(results1.insertId, title);
                              });
                            return socket.emit('createnewprojectsuccess', { success: true, message: 'Project created successfully', project: { ...data, projecttypename, id: results.insertId, deliverydate: degree === '1' ? masterdeliverydate : phdeliverydate } });
                        })
                        .catch((error) => {
                            console.error('Error creating chapters:', error);
                            return socket.emit('createnewprojectsuccess', { success: false, message: 'Error creating chapters' });
                        });
                }
            })
            .catch((error) => {
                console.error('Error creating project:', error);
                return socket.emit('createnewprojectsuccess', { success: false, message: 'Error creating project' });
            });
      });


      const insertUserProjectChapterDetails = (chapterid, title) => {
        const currentdatetime = moment().format('YYYYMMDDHHmmss');
        queryDatabase(`INSERT INTO userprojectchapterdetails (chapterid, title, content, lastUpdate) VALUES (?, ?, '', ?)`, [chapterid, title, currentdatetime])
            .then((results) => {
                console.log("chapter details created successfully:", results);
            })
            .catch((error) => {
                console.error('Error creating chapter details:', error);
            });
      };




      socket.on('updateProjectDeliveryDate', (data) => {
        const { projectId, deliverydate } = data;
        console.log("projectid5", projectId, "deliverydate", deliverydate);
        
        queryDatabase(`UPDATE userprojects SET deliverydate = ? WHERE id = ?`, [deliverydate, projectId])
            .then((results) => {
                console.log("project delivery date updated successfully:", results);
                return socket.emit('updateProjectDeliveryDateSuccess', { success: true, message: 'Project delivery date updated successfully', deliverydate: deliverydate });
            })
            .catch((error) => {
                console.error('Error updating project delivery date:', error);
                return socket.emit('updateProjectDeliveryDateSuccess', { success: false, message: 'Error updating project delivery date' });
            });
      });

      socket.on('updateProjectEnrollmentDate', (data) => {
        const { projectId, enrolldate } = data;
        console.log("projectid6", projectId, "enrolldate", enrolldate);
        
        queryDatabase(`UPDATE userprojects SET enrolldate = ? WHERE id = ?`, [enrolldate, projectId])
            .then((results) => {
                console.log("project enrollment date updated successfully:", results);
                return socket.emit('updateProjectEnrollmentDateSuccess', { success: true, message: 'Project enrollment date updated successfully', enrolldate: enrolldate });
            })
            .catch((error) => {
                console.error('Error updating project enrollment date:', error);
                return socket.emit('updateProjectEnrollmentDateSuccess', { success: false, message: 'Error updating project enrollment date' });
            });
      });



      socket.on('addadvisorsandsubadvisors', (data) => {
        const { projectid, advisor, subadvisors } = data;
        
        

        // Check if projectid exists in projectadvisors
        queryDatabase('SELECT * FROM projectadvisors WHERE projectid = ?', [projectid])
            .then((results) => {
                if (results.length > 0) {
                    // Update advisor
                    queryDatabase('UPDATE projectadvisors SET advisorid = ?, fullname = ?, email = ?, avatar = ? WHERE projectid = ?', [advisor.id, advisor.fullname, advisor.email, advisor.avatar, projectid])
                        .then((results) => {
                            console.log("advisor updated successfully:", results);

                            // Insert subadvisors
                            const subadvisorsPromises = subadvisors.map(subadvisor => {
                                return queryDatabase('INSERT INTO projectsubadvisors (projectid, advisorid, fullname, email, avatar) VALUES (?, ?, ?, ?, ?)', [projectid, subadvisor.id, subadvisor.fullname, subadvisor.email, subadvisor.avatar]);
                            });
                            Promise.all(subadvisorsPromises)
                                .then((results) => {
                                    console.log("subadvisors inserted successfully:", results);
                                    console.log("projectid7", projectid, "advisor", advisor, "subadvisors", subadvisors);
                                    return socket.emit('addadvisorsandsubadvisorsSuccess', { success: true, message: 'Advisor and subadvisors added successfully', advisor: advisor, subadvisors: subadvisors });
                                })
                                .catch((error) => {
                                    console.error('Error inserting subadvisors:', error);
                                    return socket.emit('addadvisorsandsubadvisorsSuccess', { success: false, message: 'Error inserting subadvisors' });
                                });
                        })
                        .catch((error) => {
                            console.error('Error updating advisor:', error);
                        });
                } else {
                    // Insert advisor
                    queryDatabase('INSERT INTO projectadvisors (projectid, advisorid, fullname, email, avatar) VALUES (?, ?, ?, ?, ?)', [projectid, advisor.id, advisor.fullname, advisor.email, advisor.avatar])
                        .then((results) => {
                            console.log("advisor inserted successfully:", results);
                            // Insert subadvisors
                            const subadvisorsPromises = subadvisors.map(subadvisor => {
                                return queryDatabase('INSERT INTO projectsubadvisors (projectid, advisorid, fullname, email, avatar) VALUES (?, ?, ?, ?, ?)', [projectid, subadvisor.id, subadvisor.fullname, subadvisor.email, subadvisor.avatar]);
                            });
                            Promise.all(subadvisorsPromises)
                                .then((results) => {
                                    console.log("subadvisors inserted successfully:", results);
                                    console.log("projectid8", projectid, "advisor", advisor, "subadvisors", subadvisors);
                                    return socket.emit('addadvisorsandsubadvisorsSuccess', { success: true, message: 'Advisor and subadvisors added successfully', advisor: advisor, subadvisors: subadvisors });
                                })
                                .catch((error) => {
                                    console.error('Error inserting subadvisors:', error);
                                    return socket.emit('addadvisorsandsubadvisorsSuccess', { success: false, message: 'Error inserting subadvisors' });
                                });
                        })
                        .catch((error) => {
                            console.error('Error inserting advisor:', error);
                        });
                }
            })
            .catch((error) => {
                console.error('Error checking projectid in projectadvisors:', error);
            });
      });


      socket.on('updateprojectabstract', (data) => {
        const { projectid, abstract } = data;
        console.log("projectid9", projectid, "abstract", abstract);
        
        queryDatabase('UPDATE userprojects SET abstract = ? WHERE id = ?', [abstract, projectid])
            .then((results) => {
                console.log("project abstract updated successfully:", results);
                return socket.emit('updateprojectabstractsuccess', { success: true, message: 'Project abstract updated successfully', abstract: abstract });
            })
            .catch((error) => {
                console.error('Error updating project abstract:', error);
                return socket.emit('updateprojectabstractsuccess', { success: false, message: 'Error updating project abstract' });
            });
      });

      socket.on('updateprojectchapter', (data) => {
        const { projectid, chapterid, chapter, type, sort } = data;
        console.log("projectid10", projectid, "chapterid", chapterid, "chapter", chapter, "type", type, "sort", sort);
        
        queryDatabase('UPDATE userprojectchapters SET title = ? WHERE id = ?', [chapter, chapterid])
            .then((results) => {
                console.log("project chapter updated successfully:", results);
                return socket.emit('updateprojectchaptersuccess', { success: true, message: 'Project chapter updated successfully', chapter: chapter, chapterid: chapterid });
            })
            .catch((error) => {
                console.error('Error updating project chapter:', error);
                return socket.emit('updateprojectchaptersuccess', { success: false, message: 'Error updating project chapter' });
            });
      });

      socket.on('addprojectchapter', (data) => {
        const { projectid, chapter, type, sort } = data;
        const currentdatetime = moment().format('YYYYMMDDHHmmss');
        console.log("projectid11", projectid, "chapter", chapter, "type", type, "sort", sort);
        
        queryDatabase('INSERT INTO userprojectchapters (projectid, title, sort, date) VALUES (?, ?, ?, ?)', [projectid, chapter, sort+1, currentdatetime])
            .then((results) => {
                console.log("project chapter added successfully:", results);
                ['Introduction','Literature Review','Methodology','Results','Discussion','Conclusion','Bibliography'].forEach((title) => {
                    insertUserProjectChapterDetails(results.insertId, title);
                  });
                return socket.emit('addprojectchaptersuccess', { success: true, message: 'Project chapter added successfully', chapter: chapter, chapterid: results.insertId,sort: sort+1 });
            })
            .catch((error) => {
                console.error('Error adding project chapter:', error);
                return socket.emit('addprojectchaptersuccess', { success: false, message: 'Error adding project chapter' });
            });
      });

      socket.on('deleteprojectchapter', (data) => {
        const { projectid, chapterid } = data;
        console.log("projectid12", projectid, "chapterid", chapterid);
        
        queryDatabase('DELETE FROM userprojectchapters WHERE id = ?', [chapterid])
            .then((results) => {
                console.log("project chapter deleted successfully:", results);
                    

                queryDatabase('DELETE FROM userprojectchapterdetails WHERE chapterid = ?', [chapterid])
                    .then((results1) => {
                        console.log("project chapter details deleted successfully:", results1);
                        
                    })
                    .catch((error) => {
                        console.error('Error deleting project chapter:', error);
                        return socket.emit('deleteprojectchaptersuccess', { success: false, message: 'Error deleting project chapter' });
                    });
                    return socket.emit('deleteprojectchaptersuccess', { success: true, message: 'Project chapter deleted successfully', chapterid: chapterid });
            })
            .catch((error) => {
                console.error('Error deleting project chapter:', error);
                return socket.emit('deleteprojectchaptersuccess', { success: false, message: 'Error deleting project chapter' });
            });
      });




      socket.on('joinProject', (data) => {
        const { projectid } = data;
        console.log("joinProject", projectid,"socketid", socket.id);

        // socket.rooms.forEach(room => {
        //     if (room !== socket.id) {
        //       socket.leave(room);
        //     }
        //   });

        Object.keys(socket.rooms).forEach(room => {
            if (room.startsWith('Project-') && room !== socket.id) {
                socket.leave(room);
                console.log(`Left room: ${room}`);
            }
        });


        socket.join(`Project-${projectid}`);
        // Track room membership
        if (!projectRooms.has(`Project-${projectid}`)) {
            projectRooms.set(`Project-${projectid}`, new Set());
        }
        projectRooms.get(`Project-${projectid}`).add(socket.id);

        io.to(`Project-${projectid}`).emit('joinProjectSuccess', { 
            projectid, 
            userId: socket.id,
            users: Array.from(projectRooms.get(`Project-${projectid}`)).length
          });


        socket.emit('joinProjectSuccessResult', { success: true, message: 'Joined room successfully' });
      });



      socket.on('joinChapter', (data) => {
        const { chapterid } = data;
        console.log("joinChapter", chapterid,"socketid", socket.id);

        // socket.rooms.forEach(room => {
        //     if (room !== socket.id) {
        //       socket.leave(room);
        //     }
        //   });

        Object.keys(socket.rooms).forEach(room => {
            if (room.startsWith('Chapter-') && room !== socket.id) {
                socket.leave(room);
                console.log(`Left room: ${room}`);
            }
        });


        socket.join(`Chapter-${chapterid}`);
        // Track room membership
        if (!projectRooms.has(`Chapter-${chapterid}`)) {
            projectRooms.set(`Chapter-${chapterid}`, new Set());
        }
        projectRooms.get(`Chapter-${chapterid}`).add(socket.id);

        io.to(`Chapter-${chapterid}`).emit('joinChapterSuccess', { 
            chapterid, 
            userId: socket.id,
            users: Array.from(projectRooms.get(`Chapter-${chapterid}`)).length
          });


        socket.emit('joinChapterSuccessResult', { success: true, message: 'Joined room successfully' });
      });


      socket.on('joinChapterTitle', (data) => {
        const { chapterid } = data;
        console.log("joinChapterTitle", chapterid,"socketid", socket.id);

        // socket.rooms.forEach(room => {
        //     if (room !== socket.id) {
        //       socket.leave(room);
        //     }
        //   });

        Object.keys(socket.rooms).forEach(room => {
            if (room.startsWith('ChapterTitle-') && room !== socket.id) {
                socket.leave(room);
                console.log(`Left room: ${room}`);
            }
        });

        socket.join(`ChapterTitle-${chapterid}`);
        // Track room membership
        if (!projectRooms.has(`ChapterTitle-${chapterid}`)) {
            projectRooms.set(`ChapterTitle-${chapterid}`, new Set());
        }
        projectRooms.get(`ChapterTitle-${chapterid}`).add(socket.id);

        io.to(`ChapterTitle-${chapterid}`).emit('joinChapterTitleSuccess', { 
            chapterid, 
            userId: socket.id,
            users: Array.from(projectRooms.get(`ChapterTitle-${chapterid}`)).length
          });


        socket.emit('joinChapterTitle', { success: true, message: 'Joined room successfully' });
      });
       


    // Example event
    socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);

        // Clean up room tracking
        projectRooms.forEach((sockets, room) => {
            if (sockets.has(socket.id)) {
              sockets.delete(socket.id);
              if (sockets.size === 0) {
                projectRooms.delete(room);
              }
              io.to(room).emit('userLeft', { 
                projectId: room,
                userId: socket.id,
                users: sockets.size
              });
            }
        });
    });

});

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});