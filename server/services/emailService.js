import nodemailer from "nodemailer";

export const sendEmail = async (options)=>{
    const smtpPassword = process.env.SMTP_PASSWORD;
    const transporter = nodemailer.createTransport({
         host:process.env.SMTP_HOST,
         port:process.env.SMTP_PORT,
         service:process.env.SMTP_SERVICE,
         auth:{
            user:process.env.SMTP_EMAIL,
            pass:process.env.SMTP_SERVICE === "gmail"
                ? smtpPassword?.replace(/\s/g, "")
                : smtpPassword,
        },

    });

    const mailOptions = {
        from: process.env.SMTP_EMAIL,
        to: options.to || options.email,
        subject: options.subject,
        html: options.html || options.message,
    };

    await transporter.sendMail(mailOptions);
};